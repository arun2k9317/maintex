const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// 1. Load Supabase credentials from src/constants/env.ts
const envPath = path.join(__dirname, '../src/constants/env.ts');
if (!fs.existsSync(envPath)) {
  console.error('Error: src/constants/env.ts not found. Please set credentials first.');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
const urlMatch = envContent.match(/SUPABASE_URL\s*=\s*['"]([^'"]+)['"]/);
const keyMatch = envContent.match(/SUPABASE_ANON_KEY\s*=\s*['"]([^'"]+)['"]/);

if (!urlMatch || !keyMatch) {
  console.error('Error: Could not parse credentials from env.ts');
  process.exit(1);
}

const SUPABASE_URL = urlMatch[1];
const SUPABASE_ANON_KEY = keyMatch[1];

console.log('Connecting to Supabase project:', SUPABASE_URL);
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 2. Load mock data fixtures
const communities = require('../src/data/communities.json');
const services = require('../src/data/services.json');
const users = require('../src/data/users.json');
const serviceRequests = require('../src/data/serviceRequests.json');
const workLogs = require('../src/data/workLogs.json');

// 3. ID to UUID deterministic translation mapping
const toUuid = (id) => {
  if (!id) return null;
  if (id.includes('-') && id.length === 36) return id;

  const map = {
    c1: 'c1111111-1111-1111-1111-111111111111',
    c2: 'c2222222-2222-2222-2222-222222222222',
    c3: 'c3333333-3333-3333-3333-333333333333',
    'u-admin1': 'a1111111-1111-1111-1111-111111111111',
    'u-ct1':    'b1111111-1111-1111-1111-111111111111',
    'u-ct2':    'b2222222-2222-2222-2222-222222222222',
    'u-res1':   'd1111111-1111-1111-1111-111111111111',
    'u-res2':   'd2222222-2222-2222-2222-222222222222',
    'u-res3':   'd3333333-3333-3333-3333-333333333333',
    'u-res4':   'd4444444-4444-4444-4444-444444444444',
    'u-res5':   'd5555555-5555-5555-5555-555555555555',
    'u-tech1':  'e1111111-1111-1111-1111-111111111111',
    'u-tech2':  'e2222222-2222-2222-2222-222222222222',
    'u-tech3':  'e3333333-3333-3333-3333-333333333333',
    'u-tech4':  'e4444444-4444-4444-4444-444444444444',
    'u-pub1':   'f1111111-1111-1111-1111-111111111111',
  };

  return map[id] || id;
};

async function seed() {
  try {
    console.log('\n--- Step 1: Seeding Services ---');
    // Clear and insert services
    await supabase.from('services').delete().neq('id', 'clear-all');
    const serviceRows = services.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      description: s.description,
      base_price: s.basePrice,
      estimated_duration_mins: s.estimatedDurationMins,
      active: s.active,
    }));
    const { error: sError } = await supabase.from('services').insert(serviceRows);
    if (sError) throw sError;
    console.log(`Successfully seeded ${serviceRows.length} services.`);

    console.log('\n--- Step 2: Seeding Properties ---');
    // Clear properties
    await supabase.from('properties').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    const propertyRows = communities.map((c) => ({
      id: toUuid(c.id),
      name: c.name,
      property_type: c.propertyType,
      amc_plan: c.amcPlan,
      address: c.address,
      city: c.city,
      total_units: c.totalUnits,
      caretaker_id: null, // caretakers do not exist in profiles yet
      amc_service_ids: c.amcServiceIds,
      amc_contract: c.amcContract,
    }));
    const { error: pError } = await supabase.from('properties').insert(propertyRows);
    if (pError) throw pError;
    console.log(`Successfully seeded ${propertyRows.length} properties.`);

    console.log('\n--- Step 3: Registering Users & Creating Profiles ---');
    const uuidToEmail = {};
    for (const u of users) {
      const mappedId = toUuid(u.id);
      uuidToEmail[mappedId] = u.email;

      console.log(`Registering user: ${u.name} (${u.email})`);
      
      // Sign up the user in Supabase Auth (which runs our profiles table SQL trigger)
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: u.email.toLowerCase(),
        password: u.password || 'maintex123',
        options: {
          data: {
            name: u.name,
            role: u.role,
            phone: u.phone,
            property_id: toUuid(u.propertyId),
            block: u.block,
            unit_number: u.unitNumber,
            ownership: u.ownership,
            address: u.address,
            staff_type: u.staffType,
            skills: u.skills || [],
            available: u.available ?? true,
          }
        }
      });

      if (signUpError) {
        // If user already signed up, retrieve profile and update properties
        if (signUpError.message.includes('already registered')) {
          console.log(`User already registered. Updating profile row...`);
        } else {
          console.warn(`Signup warning for ${u.email}:`, signUpError.message);
        }
      }

      // Force direct profile record insert/update to ensure exact mock mapping links are correct
      const profileRow = {
        id: mappedId, // override trigger with our exact mapped UUID
        name: u.name,
        email: u.email.toLowerCase(),
        phone: u.phone,
        role: u.role,
        property_id: toUuid(u.propertyId),
        block: u.block,
        unit_number: u.unitNumber,
        ownership: u.ownership,
        address: u.address,
        staff_type: u.staffType,
        skills: u.skills || [],
        available: u.available ?? true,
      };

      const { error: profError } = await supabase.from('profiles').upsert(profileRow);
      if (profError) {
        console.warn(`Profile upsert error for ${u.email}:`, profError.message);
      }
    }

    console.log('\n--- Step 4: Re-linking Properties to Caretakers ---');
    for (const c of communities) {
      if (c.caretakerId) {
        const { error: linkError } = await supabase
          .from('properties')
          .update({ caretaker_id: toUuid(c.caretakerId) })
          .eq('id', toUuid(c.id));
        if (linkError) throw linkError;
      }
    }
    console.log('Linked properties to their assigned caretakers.');

    console.log('\n--- Step 5: Seeding Service Requests ---');
    await supabase.from('service_requests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    const requestRows = serviceRequests.map((r) => ({
      id: toUuid(r.id),
      ticket_no: r.ticketNo,
      service_id: r.serviceId,
      property_id: toUuid(r.propertyId),
      unit_number: r.unitNumber,
      address: r.address,
      raised_by_id: toUuid(r.raisedById),
      raised_by_role: r.raisedByRole,
      assigned_technician_id: toUuid(r.assignedTechnicianId),
      status: r.status,
      priority: r.priority,
      description: r.description,
      scheduled_for: r.scheduledFor,
      created_at: r.createdAt,
      updated_at: r.updatedAt,
    }));
    const { error: reqError } = await supabase.from('service_requests').insert(requestRows);
    if (reqError) throw reqError;
    console.log(`Successfully seeded ${requestRows.length} service requests.`);

    console.log('\n--- Step 6: Seeding Work Logs ---');
    await supabase.from('work_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    const logRows = workLogs.map((wl) => ({
      id: toUuid(wl.id),
      request_id: toUuid(wl.requestId),
      technician_id: toUuid(wl.technicianId),
      status: wl.status,
      remarks: wl.remarks,
      photo_uris: wl.photoUris || [],
      signature_uri: wl.signatureUri,
      started_at: wl.startedAt,
      completed_at: wl.completedAt,
      created_at: wl.createdAt,
    }));
    const { error: logError } = await supabase.from('work_logs').insert(logRows);
    if (logError) throw logError;
    console.log(`Successfully seeded ${logRows.length} technician work logs.`);

    console.log('\n=========================================');
    console.log('🎉 Live Supabase Database Seeding Completed!');
    console.log('=========================================');
  } catch (error) {
    console.error('Fatal Seeding Error:', error);
    process.exit(1);
  }
}

seed();
