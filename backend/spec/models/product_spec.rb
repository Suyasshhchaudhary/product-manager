require 'rails_helper'

RSpec.describe Product, type: :model do
  it "is valid with valid attributes" do
    expect(build(:product)).to be_valid
  end

  it "requires a name" do
    product = build(:product, name: "")
    expect(product).not_to be_valid
    expect(product.errors[:name]).to include("can't be blank")
  end

  it "requires a case-insensitively unique name" do
    create(:product, name: "Widget")
    expect(build(:product, name: "widget")).not_to be_valid
  end

  it "rejects a negative price" do
    expect(build(:product, price: -1)).not_to be_valid
  end

  it "rejects a non-integer quantity" do
    expect(build(:product, quantity: 1.5)).not_to be_valid
  end
end
