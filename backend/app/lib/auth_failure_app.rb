# Warden calls this whenever authenticate_user! fails (missing, expired,
# malformed or revoked token). It renders the same error envelope that
# ErrorHandler produces, so the client handles 401s like any other error.
class AuthFailureApp < Devise::FailureApp
  def respond
    self.status = 401
    self.content_type = "application/json"
    self.response_body = {
      error: { status: 401, code: "unauthorized", message: "You need to sign in to continue" }
    }.to_json
  end
end
