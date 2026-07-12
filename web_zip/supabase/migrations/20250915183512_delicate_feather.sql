-- Update MultiCardFeature modules to include image fields for each card
UPDATE modules 
SET content = jsonb_set(
  content,
  '{cards}',
  (
    SELECT jsonb_agg(
      card || jsonb_build_object('imageUrl', '/rectangle-9.svg')
    )
    FROM jsonb_array_elements(content->'cards') AS card
  )
)
WHERE type = 'MultiCardFeature' AND content ? 'cards';