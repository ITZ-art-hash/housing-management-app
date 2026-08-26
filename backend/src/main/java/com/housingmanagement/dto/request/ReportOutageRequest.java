package com.housingmanagement.dto.request;

import jakarta.validation.constraints.Size;

public record ReportOutageRequest(

        String powerBackupUsed,

        @Size(max = 2000, message = "Notes must be at most 2000 characters")
        String notes
) {
}
