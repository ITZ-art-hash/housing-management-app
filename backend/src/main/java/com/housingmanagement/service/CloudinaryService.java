package com.housingmanagement.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;

@Slf4j
@Service
public class CloudinaryService {

    @Value("${app.cloudinary.cloud-name}")
    private String cloudName;

    @Value("${app.cloudinary.api-key}")
    private String apiKey;

    @Value("${app.cloudinary.api-secret}")
    private String apiSecret;

    private final HttpClient httpClient = HttpClient.newHttpClient();

    /**
     * Deletes an asset from Cloudinary via a signed Admin API call. Best-effort: logs and
     * returns on failure rather than throwing, so a Cloudinary outage never blocks removing
     * the corresponding property_photos row.
     */
    public void destroy(String publicId) {
        if (publicId == null || publicId.isBlank()) {
            return;
        }
        try {
            long timestamp = Instant.now().getEpochSecond();
            String paramsToSign = "public_id=" + publicId + "&timestamp=" + timestamp;
            String signature = sha1Hex(paramsToSign + apiSecret);

            String body = "public_id=" + urlEncode(publicId)
                    + "&api_key=" + urlEncode(apiKey)
                    + "&timestamp=" + timestamp
                    + "&signature=" + signature;

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.cloudinary.com/v1_1/" + cloudName + "/image/destroy"))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 300) {
                log.warn("Cloudinary destroy failed for public_id={}: status={} body={}",
                        publicId, response.statusCode(), response.body());
            }
        } catch (Exception e) {
            log.warn("Failed to delete Cloudinary asset public_id={}", publicId, e);
        }
    }

    private static String sha1Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-1");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-1 algorithm unavailable", e);
        }
    }

    private static String urlEncode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
