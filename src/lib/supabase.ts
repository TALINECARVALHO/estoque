import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://qkvwodrkzrnfgszufcgw.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFrdndvZHJrenJuZmdzenVmY2d3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY3NjYxMTMsImV4cCI6MjA5MjM0MjExM30.OXIfXK0Su10I9WpaAmeSF8_opkeT-43jpJE4AKpAGHc';

export const supabase = createClient(supabaseUrl, supabaseKey);
