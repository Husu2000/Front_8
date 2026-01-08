/**
 * Script to fetch Swagger JSON from the API
 * This can be used to update the API client when the backend changes
 */

import https from 'https';
import http from 'http';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SWAGGER_URL = 'http://localhost:5232/swagger/v1/swagger.json';
const OUTPUT_FILE = join(__dirname, '..', 'swagger.json');

function fetchSwagger() {
  return new Promise((resolve, reject) => {
    const protocol = SWAGGER_URL.startsWith('https') ? https : http;
    
    protocol.get(SWAGGER_URL, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            // Validate JSON
            const json = JSON.parse(data);
            fs.writeFileSync(OUTPUT_FILE, JSON.stringify(json, null, 2));
            console.log(`✅ Swagger JSON saved to ${OUTPUT_FILE}`);
            console.log(`📋 API Title: ${json.info.title}`);
            console.log(`📋 API Version: ${json.info.version}`);
            console.log(`📋 Endpoints: ${Object.keys(json.paths || {}).length}`);
            resolve(json);
          } catch (error) {
            reject(new Error(`Failed to parse JSON: ${error.message}`));
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
        }
      });
    }).on('error', (error) => {
      reject(new Error(`Failed to fetch Swagger JSON: ${error.message}`));
    });
  });
}

// Run the script
fetchSwagger()
  .then(() => {
    console.log('\n✨ Swagger JSON updated successfully!');
    console.log('💡 Note: The API client code is manually maintained.');
    console.log('   Update src/api/ files if the API structure changes.\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error:', error.message);
    console.error('\n💡 Make sure your ASP.NET Core API is running at http://localhost:5232');
    process.exit(1);
  });

