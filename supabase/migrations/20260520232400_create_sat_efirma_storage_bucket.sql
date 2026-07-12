/*
  # SAT E.Firma Storage Bucket

  Creates a private storage bucket for storing e.firma .cer and .key files securely.
  Only authenticated users can upload/download files from this bucket.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('sat-efirma', 'sat-efirma', false, 1048576)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload e.firma files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'sat-efirma');

-- Allow authenticated users to read files
CREATE POLICY "Authenticated users can read e.firma files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'sat-efirma');

-- Allow authenticated users to update files
CREATE POLICY "Authenticated users can update e.firma files"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'sat-efirma')
  WITH CHECK (bucket_id = 'sat-efirma');

-- Allow authenticated users to delete files
CREATE POLICY "Authenticated users can delete e.firma files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'sat-efirma');
