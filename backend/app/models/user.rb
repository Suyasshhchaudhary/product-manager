class User < ApplicationRecord
  include Devise::JWT::RevocationStrategies::JTIMatcher

  devise :database_authenticatable, :registerable, :validatable,
         :jwt_authenticatable, jwt_revocation_strategy: self

  # Never serialize the password hash or the revocation token
  def as_json(options = {})
    super({ only: %i[id email created_at] }.merge(options))
  end
end
