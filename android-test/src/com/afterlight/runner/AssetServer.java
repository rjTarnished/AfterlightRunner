package com.afterlight.runner;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** Serves packaged game assets over a device-local origin. */
final class AssetServer implements Closeable {
    static final int PORT = 17642;
    static final String HOST = "127.0.0.1";
    static final String ORIGIN = "http://" + HOST + ":" + PORT;
    private static final Pattern RANGE = Pattern.compile("bytes=(\\d*)-(\\d*)");
    private final ZipFile apk;
    private final ServerSocket listener;
    private final ExecutorService clients = Executors.newFixedThreadPool(6);

    AssetServer(String packagePath) throws IOException {
        apk = new ZipFile(packagePath);
        listener = new ServerSocket();
        try {
            listener.setReuseAddress(true);
            listener.bind(new InetSocketAddress(InetAddress.getByName(HOST), PORT));
        } catch (IOException error) {
            close();
            throw error;
        }
        Thread acceptor = new Thread(this::accept, "Afterlight asset listener");
        acceptor.setDaemon(true);
        acceptor.start();
    }

    private void accept() {
        while (!listener.isClosed()) {
            try {
                Socket socket = listener.accept();
                try { clients.execute(() -> handle(socket)); }
                catch (RuntimeException closing) { socket.close(); }
            } catch (IOException error) {
                return;
            }
        }
    }

    private void handle(Socket socket) {
        try (Socket connection = socket) {
            connection.setSoTimeout(5000);
            InputStream input = new BufferedInputStream(connection.getInputStream());
            OutputStream output = new BufferedOutputStream(connection.getOutputStream());
            String request = readLine(input);
            if (request == null || request.isEmpty()) return;
            String[] tokens = request.split(" ", 3);
            if (tokens.length != 3) { respond(output, 400, "Bad Request", "", 0); return; }
            boolean head = "HEAD".equals(tokens[0]);
            if (!head && !"GET".equals(tokens[0])) {
                respond(output, 405, "Method Not Allowed", "Allow: GET, HEAD\r\n", 0);
                return;
            }

            String range = null, host = null;
            for (int i = 0; i < 64; i++) {
                String header = readLine(input);
                if (header == null) return;
                if (header.isEmpty()) break;
                int colon = header.indexOf(':');
                if (colon < 0 || i == 63) { respond(output, 400, "Bad Request", "", 0); return; }
                String name = header.substring(0, colon);
                String value = header.substring(colon + 1).trim();
                if (name.equalsIgnoreCase("Range")) range = value;
                if (name.equalsIgnoreCase("Host")) host = value;
            }
            if (!(HOST + ":" + PORT).equals(host)) {
                respond(output, 403, "Forbidden", "", 0); return;
            }
            URI uri = URI.create(tokens[1]);
            String path = uri.getPath();
            if (uri.isAbsolute() || uri.getRawAuthority() != null || path == null ||
                    !path.startsWith("/") || path.contains("..") || path.indexOf('\\') >= 0) {
                respond(output, 400, "Bad Request", "", 0); return;
            }
            if (path.equals("/")) path = "/index.html";
            ZipEntry asset = apk.getEntry("assets" + path);
            if (asset == null || asset.isDirectory()) {
                respond(output, 404, "Not Found", "", 0); return;
            }
            sendAsset(output, asset, path, range, head);
        } catch (IllegalArgumentException | IOException ignored) {
            // A malformed request or a browser that cancelled a transfer can close its own socket.
        }
    }

    private void sendAsset(OutputStream output, ZipEntry asset, String path, String range, boolean head)
            throws IOException {
        long length = asset.getSize();
        long start = 0, end = length - 1;
        String headers = "Content-Type: " + mimeType(path) + "\r\nAccept-Ranges: bytes\r\n";
        if (range != null) {
            Matcher parts = RANGE.matcher(range);
            try {
                if (!parts.matches() || (parts.group(1).isEmpty() && parts.group(2).isEmpty()))
                    throw new NumberFormatException();
                if (parts.group(1).isEmpty()) {
                    start = Math.max(0, length - Long.parseLong(parts.group(2)));
                } else {
                    start = Long.parseLong(parts.group(1));
                    if (!parts.group(2).isEmpty()) end = Math.min(end, Long.parseLong(parts.group(2)));
                }
                if (start > end) throw new NumberFormatException();
            } catch (NumberFormatException invalidRange) {
                respond(output, 416, "Range Not Satisfiable", "Content-Range: bytes */" + length + "\r\n", 0);
                return;
            }
            headers += "Content-Range: bytes " + start + "-" + end + "/" + length + "\r\n";
        }
        long remaining = end - start + 1;
        respond(output, range == null ? 200 : 206, range == null ? "OK" : "Partial Content", headers, remaining);
        if (head) return;
        try (InputStream content = apk.getInputStream(asset)) {
            while (start > 0) {
                long skipped = content.skip(start);
                if (skipped == 0) throw new IOException("Could not seek packaged asset");
                start -= skipped;
            }
            byte[] buffer = new byte[16384];
            while (remaining > 0) {
                int count = content.read(buffer, 0, (int) Math.min(buffer.length, remaining));
                if (count < 0) break;
                output.write(buffer, 0, count);
                remaining -= count;
            }
            output.flush();
        }
    }

    private static String readLine(InputStream input) throws IOException {
        ByteArrayOutputStream line = new ByteArrayOutputStream();
        for (int i = 0; i < 8192; i++) {
            int next = input.read();
            if (next == -1) return null;
            if (next == '\n') return new String(line.toByteArray(), StandardCharsets.US_ASCII);
            if (next != '\r') line.write(next);
        }
        throw new IOException("Request line too long");
    }

    private static void respond(OutputStream output, int status, String reason, String headers, long size)
            throws IOException {
        String response = "HTTP/1.1 " + status + " " + reason + "\r\n" + headers
                + "Content-Length: " + size + "\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n";
        output.write(response.getBytes(StandardCharsets.US_ASCII));
        output.flush();
    }

    private static String mimeType(String path) {
        String extension = path.substring(path.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (extension) {
            case "html": return "text/html; charset=utf-8";
            case "js":
            case "mjs": return "text/javascript; charset=utf-8";
            case "css": return "text/css; charset=utf-8";
            case "json": return "application/json; charset=utf-8";
            case "png": return "image/png";
            case "jpg":
            case "jpeg": return "image/jpeg";
            case "webp": return "image/webp";
            case "mp3": return "audio/mpeg";
            case "wav": return "audio/wav";
            default: return "application/octet-stream";
        }
    }

    @Override public void close() throws IOException {
        clients.shutdownNow();
        try { listener.close(); }
        finally { apk.close(); }
    }
}
