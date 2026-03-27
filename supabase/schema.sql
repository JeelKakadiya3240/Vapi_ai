-- Jeel Restaurant Schema

create table menu_items (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  ingredients text[],
  spice_level integer default 0 check (spice_level between 0 and 5),
  price numeric(10,2) not null,
  category text not null,
  is_available boolean default true,
  created_at timestamp with time zone default now()
);

create table orders (
  id uuid default gen_random_uuid() primary key,
  order_id text unique not null,
  customer_name text not null,
  customer_phone text not null,
  status text default 'pending' check (status in ('pending','confirmed','preparing','ready','completed','cancelled')),
  total_amount numeric(10,2) not null,
  pickup_time text,
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table order_items (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references orders(id) on delete cascade,
  menu_item_id uuid references menu_items(id),
  item_name text not null,
  quantity integer not null default 1,
  price numeric(10,2) not null,
  created_at timestamp with time zone default now()
);

-- Auto update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger orders_updated_at
  before update on orders
  for each row execute function update_updated_at();

-- Seed menu items (from original project)
insert into menu_items (name, description, ingredients, spice_level, price, category) values
('Butter Chicken', 'Creamy tomato-based curry with tender chicken', ARRAY['chicken','tomato','cream','butter','spices'], 2, 14.99, 'Main Course'),
('Chicken Biryani', 'Fragrant basmati rice with spiced chicken', ARRAY['chicken','basmati rice','saffron','spices','onion'], 3, 13.99, 'Rice'),
('Paneer Tikka', 'Grilled cottage cheese with peppers and spices', ARRAY['paneer','bell peppers','yogurt','spices'], 2, 12.99, 'Starter'),
('Dal Makhani', 'Slow-cooked black lentils in rich creamy sauce', ARRAY['black lentils','cream','butter','spices'], 1, 10.99, 'Main Course'),
('Chicken Vindaloo', 'Fiery Goan-style curry with potatoes', ARRAY['chicken','potato','vinegar','red chili','spices'], 5, 15.99, 'Main Course'),
('Garlic Naan', 'Soft leavened bread with garlic and butter', ARRAY['flour','garlic','butter','yeast'], 0, 3.99, 'Bread'),
('Mango Lassi', 'Sweet yogurt drink with fresh mango', ARRAY['yogurt','mango','sugar','cardamom'], 0, 4.99, 'Drinks'),
('Samosa', 'Crispy pastry filled with spiced potatoes and peas', ARRAY['potato','peas','spices','pastry'], 2, 5.99, 'Starter'),
('Lamb Rogan Josh', 'Aromatic Kashmiri lamb curry', ARRAY['lamb','yogurt','spices','onion'], 3, 16.99, 'Main Course'),
('Chana Masala', 'Spiced chickpea curry', ARRAY['chickpeas','tomato','onion','spices'], 2, 10.99, 'Main Course'),
('Gulab Jamun', 'Soft milk dumplings in rose syrup', ARRAY['milk powder','rose water','sugar','cardamom'], 0, 5.99, 'Dessert'),
('Tandoori Chicken', 'Marinated chicken cooked in clay oven', ARRAY['chicken','yogurt','tandoori spices','lemon'], 3, 14.99, 'Starter');
