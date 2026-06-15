const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY);

async function check() {
  const { data, error } = await supabase
    .from('businesses')
    .select('id, name, slug, notification_settings');
  if (error) {
    console.error(error);
    return;
  }
  console.log("Businesses in DB:");
  data.forEach(b => {
    console.log(`- ID: ${b.id} | Name: ${b.name} | Slug: ${b.slug} | Settings:`, JSON.stringify(b.notification_settings));
  });
}

check();
