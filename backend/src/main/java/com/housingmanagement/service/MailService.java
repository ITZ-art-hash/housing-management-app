package com.housingmanagement.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${app.mail.from:no-reply@housingmanagement.com}")
    private String fromAddress;

    /**
     * Sends a plain-text email, or logs it when {@code app.mail.enabled} is
     * false (the default) so local/dev environments never need real SMTP
     * credentials configured to exercise these flows.
     */
    public void send(String to, String subject, String body) {
        if (!mailEnabled) {
            log.info("Email sending disabled (app.mail.enabled=false) — would send to {}: [{}] {}", to, subject, body);
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        mailSender.send(message);
        log.info("Email sent to {}: {}", to, subject);
    }
}
