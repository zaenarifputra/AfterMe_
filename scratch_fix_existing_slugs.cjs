const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY);

function parseNotificationSettings(settings) {
  const defaultSettings = {
    enabled: true,
    minutesBefore: 60,
    messageTemplate: 'Reminder: Your appointment at {business} is at {time}.',
    planId: 'starter',
    cmsConfig: {
      components: [],
    },
  };
  if (typeof settings === 'string') {
    try {
      return { ...defaultSettings, ...JSON.parse(settings) };
    } catch {
      return defaultSettings;
    }
  }
  return { ...defaultSettings, ...(settings ?? {}) };
}

async function run() {
  const { data: businesses, error: fetchError } = await supabase
    .from('businesses')
    .select('id, name, slug, notification_settings');

  if (fetchError) {
    console.error("Error fetching businesses:", fetchError);
    return;
  }

  console.log(`Found ${businesses.length} businesses in database.`);

  for (const biz of businesses) {
    const settings = parseNotificationSettings(biz.notification_settings);
    const isPendingPayment = (settings.selectedPlan === 'growth' || settings.selectedPlan === 'pro') && settings.planId === 'starter';

    if (isPendingPayment && biz.slug !== null) {
      console.log(`Fixing business "${biz.name}" (ID: ${biz.id}): slug is currently "${biz.slug}" but payment is pending. Nullifying slug and deleting tenant...`);
      
      // Update business slug to null
      const { error: updateError } = await supabase
        .from('businesses')
        .update({ slug: null })
        .eq('id', biz.id);

      if (updateError) {
        console.error(`Error nullifying slug for ${biz.name}:`, updateError);
        continue;
      }

      // Delete tenant subdomain entry
      const { error: tenantError } = await supabase
        .from('tenants')
        .delete()
        .eq('id', biz.id);

      if (tenantError && tenantError.code !== '42P01') {
        console.error(`Error deleting tenant for ${biz.name}:`, tenantError);
      } else {
        console.log(`Successfully fixed "${biz.name}".`);
      }
    }
  }
}

run();
