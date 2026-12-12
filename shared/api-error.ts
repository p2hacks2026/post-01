export type ApiErrorCode =
  | "invalid_input"
  | "not_found"
  | "presentation_not_found"
  | "slide_not_found"
  | "slide_image_not_found"
  | "comment_not_found"
  | "invalid_state"
  | "unsupported_file_type"
  | "file_too_large"
  | "upgrade_required"
  | "too_many_requests"
  | "internal_error";

export type ApiError<Code extends ApiErrorCode = ApiErrorCode> = { error: Code };

export function apiError<Code extends ApiErrorCode>(error: Code): ApiError<Code> {
  return { error };
}
