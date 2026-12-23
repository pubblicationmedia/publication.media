
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://mawxawqqtvsmfnbexzdr.supabase.co';

const SUPABASE_ANON_KEY = 'sb_publishable_LHU87wol2DpjXSvOEU2C2A_IxhOZjmz';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
