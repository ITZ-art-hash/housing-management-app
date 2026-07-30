package com.housingmanagement.controller;

import com.housingmanagement.dto.request.GuarantorDocumentRequest;
import com.housingmanagement.dto.response.ApiResponse;
import com.housingmanagement.dto.response.GuarantorDocumentResponse;
import com.housingmanagement.service.GuarantorDocumentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tenants/{tenantId}/guarantor-documents")
@RequiredArgsConstructor
public class GuarantorDocumentController {

    private final GuarantorDocumentService guarantorDocumentService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<GuarantorDocumentResponse>>> listDocuments(@PathVariable Long tenantId) {
        return ResponseEntity.ok(ApiResponse.success("Guarantor documents retrieved", guarantorDocumentService.listDocuments(tenantId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<GuarantorDocumentResponse>> addDocument(
            @PathVariable Long tenantId, @Valid @RequestBody GuarantorDocumentRequest request) {
        GuarantorDocumentResponse document = guarantorDocumentService.addDocument(tenantId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Guarantor document added", document));
    }

    @DeleteMapping("/{documentId}")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(
            @PathVariable Long tenantId, @PathVariable Long documentId) {
        guarantorDocumentService.deleteDocument(tenantId, documentId);
        return ResponseEntity.ok(ApiResponse.success("Guarantor document deleted"));
    }
}
