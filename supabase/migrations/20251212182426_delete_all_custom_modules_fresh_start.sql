/*
  # Delete All Custom Modules - Fresh Start

  This migration removes all custom modules to start fresh with the new simplified system.
  
  1. Changes
    - Delete all records from cms_modules where is_custom = true
  
  2. Notes
    - Custom modules will now work exactly like regular modules with just a name field
    - No more complicated custom logic
*/

DELETE FROM cms_modules WHERE is_custom = true;
