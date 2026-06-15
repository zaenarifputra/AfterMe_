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

async function check() {
  let { data: bizRows, error: bizErr } = await supabase
    .from('businesses')
    .select('*')
    .not('owner_id', 'is', null)
    .not('slug', 'is', null)
    .neq('slug', '')
    .order('name');

  if (bizErr) {
    console.error(bizErr);
    return;
  }

  console.log("Before filter count:", bizRows.length);
  
  bizRows = (bizRows ?? []).filter(biz => {
    const settings = parseNotificationSettings(biz.notification_settings);
    const isPendingPayment = (settings.selectedPlan === 'growth' || settings.selectedPlan === 'pro') && settings.planId === 'starter';
    console.log(`Checking biz ID: ${biz.id} | Slug: ${biz.slug} | selectedPlan: ${settings.selectedPlan} | planId: ${settings.planId} | isPendingPayment: ${isPendingPayment}`);
    return !isPendingPayment;
  });

  console.log("After filter count:", bizRows.length);
}

check();
