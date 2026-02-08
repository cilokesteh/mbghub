-- Function to expire purchase requests
CREATE OR REPLACE FUNCTION expire_purchase_requests()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE purchase_requests
  SET 
    status = 'cancelled',
    notes = COALESCE(notes, '') || E'\n[System]: Automatically cancelled due to expiration.',
    updated_at = NOW()
  WHERE 
    status = 'open' 
    AND needed_by < NOW();
END;
$$;
