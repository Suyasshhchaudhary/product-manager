module AuthHelpers
  # "Bearer <jwt>" for the given user, as the frontend would send it
  def bearer_for(user)
    token, _payload = Warden::JWTAuth::UserEncoder.new.call(user, :user, nil)
    "Bearer #{token}"
  end
end

RSpec.configure { |config| config.include AuthHelpers, type: :request }
