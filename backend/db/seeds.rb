# Idempotent sample data: bin/rails db:seed
[
  { name: "Mechanical Keyboard", description: "Tenkeyless, hot-swappable switches", price: 89.99, quantity: 25 },
  { name: "Wireless Mouse", description: "Ergonomic, 2.4GHz + Bluetooth", price: 39.5, quantity: 60 },
  { name: "27\" Monitor", description: "1440p IPS, 144Hz", price: 279.0, quantity: 8 }
].each do |attrs|
  Product.find_or_create_by!(name: attrs[:name]) { |p| p.assign_attributes(attrs) }
end

# Demo login for local development:
User.find_or_create_by!(email: "demo@example.com") { |u| u.password = "password123" }
User.find_or_create_by!(email: "test@example.com") { |u| u.password = "password123" }
