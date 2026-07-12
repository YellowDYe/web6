/*
  # Update /blog page module_order to use BlogPage module

  Replaces the BlogGrid module with the new BlogPage module in the /blog page's module_order.
  Order: MainMenu → BlogPage → Footer
*/

UPDATE cms_pages
SET module_order = '["966389a1-be42-4512-a8fc-7b224827f24d","70bc16cf-d703-41f9-b3a4-5f815dacc85b","c309f23f-3b23-4cce-9f5f-87a04fe8f121"]'::jsonb
WHERE id = '635eafef-1e68-4a87-994a-5f8f02bb795c';
