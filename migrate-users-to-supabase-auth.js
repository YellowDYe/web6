#!/usr/bin/env node

/**
 * Migration Script: Migrate existing app_users to Supabase Authentication
 *
 * This script migrates all users in the app_users table without auth_user_id
 * to Supabase Authentication with a default password of "123456"
 *
 * Usage:
 *   node migrate-users-to-supabase-auth.js [--dry-run]
 *
 * Options:
 *   --dry-run    Preview migrations without executing
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');

// Load environment variables
const envPath = path.join(__dirname, '.env');
let supabaseUrl = '';
let supabaseServiceKey = '';

try {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const envLines = envContent.split('\n');

  for (const line of envLines) {
    if (line.startsWith('VITE_SUPABASE_URL=')) {
      supabaseUrl = line.split('=')[1].trim();
    } else if (line.startsWith('VITE_SUPABASE_SERVICE_ROLE_KEY=')) {
      supabaseServiceKey = line.split('=')[1].trim();
    }
  }
} catch (error) {
  console.error('Error reading .env file:', error.message);
  process.exit(1);
}

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables:');
  console.error('- VITE_SUPABASE_URL');
  console.error('- VITE_SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// Initialize Supabase Admin Client (requires service role key)
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Default password for all migrated users
const DEFAULT_PASSWORD = '123456';

// Migration statistics
const stats = {
  total: 0,
  successful: 0,
  failed: 0,
  skipped: 0,
  errors: []
};

async function getUnmigratedUsers() {
  console.log('📋 Fetching users without auth_user_id...\n');

  const { data, error } = await supabaseAdmin
    .from('app_users')
    .select('id, user_id, email, full_name, role_id, is_active')
    .is('auth_user_id', null)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('❌ Error fetching users:', error.message);
    throw error;
  }

  return data || [];
}

async function createAuthUser(email, password) {
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {}
  });

  if (error) {
    throw error;
  }

  return data.user;
}

async function linkAuthUserToAppUser(appUserId, authUserId) {
  const { error } = await supabaseAdmin
    .from('app_users')
    .update({
      auth_user_id: authUserId,
      migrated_to_supabase_at: new Date().toISOString(),
      temp_password_set: true,
      updated_at: new Date().toISOString()
    })
    .eq('id', appUserId);

  if (error) {
    throw error;
  }
}

async function migrateUser(user) {
  console.log(`   📧 ${user.email} (${user.user_id})`);

  if (isDryRun) {
    console.log(`      [DRY RUN] Would create auth user and link to app_users`);
    stats.successful++;
    return;
  }

  try {
    // Step 1: Create Supabase Auth user
    const authUser = await createAuthUser(user.email, DEFAULT_PASSWORD);
    console.log(`      ✅ Created auth user: ${authUser.id}`);

    // Step 2: Link auth user to app user
    await linkAuthUserToAppUser(user.id, authUser.id);
    console.log(`      ✅ Linked to app_users record`);

    stats.successful++;
  } catch (error) {
    console.log(`      ❌ Failed: ${error.message}`);
    stats.failed++;
    stats.errors.push({
      user: user.email,
      error: error.message
    });
  }
}

async function generateMigrationReport() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(__dirname, `migration-report-${timestamp}.json`);

  const report = {
    timestamp: new Date().toISOString(),
    dryRun: isDryRun,
    statistics: stats,
    errors: stats.errors
  };

  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`\n📄 Migration report saved to: ${reportPath}`);
}

async function main() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║   Supabase Authentication Migration Script                ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  if (isDryRun) {
    console.log('🔍 Running in DRY RUN mode - no changes will be made\n');
  }

  console.log(`Default Password: ${DEFAULT_PASSWORD}\n`);

  try {
    // Fetch users to migrate
    const users = await getUnmigratedUsers();
    stats.total = users.length;

    if (users.length === 0) {
      console.log('✨ No users found that need migration!');
      console.log('All users have been migrated to Supabase Auth.\n');
      return;
    }

    console.log(`Found ${users.length} user(s) to migrate:\n`);

    // Migrate each user
    for (const user of users) {
      await migrateUser(user);
    }

    // Print summary
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║   Migration Summary                                        ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    console.log(`Total Users:      ${stats.total}`);
    console.log(`✅ Successful:    ${stats.successful}`);
    console.log(`❌ Failed:        ${stats.failed}`);
    console.log(`⏭️  Skipped:       ${stats.skipped}`);

    if (stats.errors.length > 0) {
      console.log('\n⚠️  Errors encountered:');
      stats.errors.forEach(err => {
        console.log(`   - ${err.user}: ${err.error}`);
      });
    }

    // Generate report
    await generateMigrationReport();

    if (!isDryRun && stats.successful > 0) {
      console.log('\n✨ Migration completed successfully!');
      console.log(`\n⚠️  IMPORTANT: All migrated users have the password: ${DEFAULT_PASSWORD}`);
      console.log('   Please remind users to change their password after first login.\n');
    }

  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    process.exit(1);
  }
}

// Run the migration
main().catch(error => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
