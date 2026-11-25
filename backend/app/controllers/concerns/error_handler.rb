# Centralized error boundary for the API.
#
# Every exception raised inside a controller action is translated here into a
# consistent JSON envelope, so the React client never has to guess the shape
# of an error:
#
#   { "error": { "status": 422, "code": "validation_failed",
#                "message": "Validation failed", "details": { "name": ["can't be blank"] } } }
module ErrorHandler
  extend ActiveSupport::Concern

  included do
    # Order matters: rescue_from handlers are searched bottom-up, so the
    # catch-all StandardError handler must be declared first.
    rescue_from StandardError, with: :handle_internal_error
    rescue_from ActiveRecord::RecordNotFound, with: :handle_not_found
    rescue_from ActiveRecord::RecordInvalid, with: :handle_record_invalid
    rescue_from ActiveRecord::RecordNotUnique, with: :handle_conflict
    rescue_from ActionController::ParameterMissing, with: :handle_bad_request
    rescue_from ActionDispatch::Http::Parameters::ParseError, with: :handle_bad_request
  end

  private

  def handle_not_found(exception)
    render_error(:not_found, "not_found", "#{exception.model || 'Record'} not found")
  end

  def handle_record_invalid(exception)
    render_error(:unprocessable_content, "validation_failed", "Validation failed",
                 exception.record.errors.to_hash(true))
  end

  def handle_conflict(_exception)
    render_error(:conflict, "conflict", "A record with the same unique value already exists")
  end

  def handle_bad_request(exception)
    render_error(:bad_request, "bad_request", exception.message)
  end

  def handle_internal_error(exception)
    Rails.logger.error("#{exception.class}: #{exception.message}\n#{exception.backtrace&.first(10)&.join("\n")}")
    # Leak internals only in development; production gets a generic message.
    message = Rails.env.development? ? exception.message : "Something went wrong"
    render_error(:internal_server_error, "internal_error", message)
  end

  def render_error(status, code, message, details = nil)
    payload = { status: Rack::Utils.status_code(status), code: code, message: message }
    payload[:details] = details if details.present?
    render json: { error: payload }, status: status
  end
end
