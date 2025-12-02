#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

// Function to test Android bundling
function testAndroidBundling() {
  console.log('🔧 Testing Android bundling...\n');
  
  const expo = spawn('npx', ['expo', 'export', '--platform', 'android', '--dev'], {
    cwd: process.cwd(),
    stdio: 'inherit'
  });

  expo.on('close', (code) => {
    if (code === 0) {
      console.log('\n✅ Android bundling successful!');
      console.log('Your app should now work properly on Android devices.\n');
      console.log('Next steps:');
      console.log('1. Run: npx expo start');
      console.log('2. Press "a" to open Android');
      console.log('3. Or scan QR code with Expo Go app');
    } else {
      console.log(`\n❌ Android bundling failed with code ${code}`);
      console.log('Please check the error messages above.');
    }
  });

  expo.on('error', (error) => {
    console.error('❌ Failed to start bundling:', error.message);
  });
}

// Run the test
testAndroidBundling();