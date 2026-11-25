FactoryBot.define do
  factory :product do
    sequence(:name) { |n| "Product #{n}" }
    description { "A very useful product" }
    price { 19.99 }
    quantity { 10 }
  end
end
