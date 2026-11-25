module Api
  module V1
    # Email/password auth backed by Devise, issuing stateless JWTs (devise-jwt).
    #
    #   POST   /api/v1/auth/signup  { user: { email, password, password_confirmation } }
    #   POST   /api/v1/auth/login   { user: { email, password } }
    #   DELETE /api/v1/auth/logout  (Bearer token) -> revokes all of the user's tokens
    #   GET    /api/v1/auth/me      (Bearer token)
    #
    # signup/login respond with { user, token }; send the token back as
    # `Authorization: Bearer <token>`.
    class AuthController < ApplicationController
      before_action :authenticate_user!, only: %i[logout me]

      def signup
        user = User.create!(params.require(:user).permit(:email, :password, :password_confirmation))
        render json: auth_payload(user), status: :created
      end

      def login
        creds = params.require(:user).permit(:email, :password)
        user = User.find_for_authentication(email: creds[:email].to_s)

        if user&.valid_password?(creds[:password].to_s)
          render json: auth_payload(user)
        else
          render_error(:unauthorized, "invalid_credentials", "Invalid email or password")
        end
      end

      def logout
        # JTIMatcher: rotating jti invalidates every token issued so far
        current_user.update!(jti: SecureRandom.uuid)
        head :no_content
      end

      def me
        render json: { user: current_user }
      end

      private

      def auth_payload(user)
        token, _payload = Warden::JWTAuth::UserEncoder.new.call(user, :user, nil)
        { user: user, token: token }
      end
    end
  end
end
