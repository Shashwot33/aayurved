CREATE VIEW catalog.staff_therapy_history WITH (security_barrier = true) AS
SELECT id, recorded_at, actor_subject, operation, therapy_id,
       jsonb_build_object(
           'name', previous_values->'name',
           'description', previous_values->'description',
           'priceMinor', previous_values->'priceMinor',
           'displayOrder', previous_values->'displayOrder',
           'published', previous_values->'published'
       ) AS previous_values,
       jsonb_build_object(
           'name', new_values->'name',
           'description', new_values->'description',
           'priceMinor', new_values->'priceMinor',
           'displayOrder', new_values->'displayOrder',
           'published', new_values->'published'
       ) AS new_values
FROM catalog.therapy_audit;
