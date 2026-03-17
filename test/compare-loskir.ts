/**
 * Comparison test between our Rust SVG generator and @loskir/styled-qr-code-node
 * 
 * This test generates QR codes with identical styling options using both libraries
 * and saves them for visual comparison.
 */

import { QRCodeCanvas } from '@loskir/styled-qr-code-node';
import { generateQRSvg } from '../src/index.js';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const OUTPUT_DIR = './examples/output';

// Ensure output directory exists
try {
  mkdirSync(OUTPUT_DIR, { recursive: true });
} catch (e) {
  // Directory already exists
}

// Test data
const testData = 'https://fastqrjs.com/test-qr-code';

// Test configurations matching our Rust implementation
const testConfigs = [
  {
    name: 'basic-square',
    options: {
      width: 400,
      height: 400,
      data: testData,
      margin: 0,
      dotsOptions: {
        type: 'square',
        color: '#000000'
      }
    }
  },
  {
    name: 'rounded-dots',
    options: {
      width: 400,
      height: 400,
      data: testData,
      margin: 20,
      dotsOptions: {
        type: 'rounded',
        color: '#1a1a1a'
      }
    }
  },
  {
    name: 'dots-style',
    options: {
      width: 400,
      height: 400,
      data: testData,
      margin: 20,
      dotsOptions: {
        type: 'dots',
        color: '#2c3e50'
      }
    }
  },
  {
    name: 'extra-rounded',
    options: {
      width: 400,
      height: 400,
      data: testData,
      margin: 20,
      dotsOptions: {
        type: 'extra-rounded',
        color: '#8e44ad'
      }
    }
  },
  {
    name: 'gradient-linear',
    options: {
      width: 400,
      height: 400,
      data: testData,
      margin: 20,
      dotsOptions: {
        type: 'dots',
        gradient: {
          type: 'linear',
          rotation: 0,
          colorStops: [
            { offset: 0, color: '#FF6B6B' },
            { offset: 1, color: '#4ECDC4' }
          ]
        }
      }
    }
  },
  {
    name: 'gradient-radial',
    options: {
      width: 400,
      height: 400,
      data: testData,
      margin: 20,
      dotsOptions: {
        type: 'dots',
        gradient: {
          type: 'radial',
          rotation: 0,
          colorStops: [
            { offset: 0, color: '#667eea' },
            { offset: 1, color: '#764ba2' }
          ]
        }
      }
    }
  },
  {
    name: 'custom-corners',
    options: {
      width: 400,
      height: 400,
      data: testData,
      margin: 20,
      dotsOptions: {
        type: 'rounded',
        color: '#2c3e50'
      },
      cornersSquareOptions: {
        type: 'extra-rounded',
        color: '#e74c3c'
      },
      cornersDotOptions: {
        type: 'dot',
        color: '#3498db'
      }
    }
  },
  {
    name: 'with-background',
    options: {
      width: 500,
      height: 500,
      data: testData,
      margin: 30,
      dotsOptions: {
        type: 'extra-rounded',
        color: '#8e44ad'
      },
      cornersSquareOptions: {
        type: 'dot',
        color: '#9b59b6'
      },
      cornersDotOptions: {
        type: 'square',
        color: '#8e44ad'
      },
      backgroundOptions: {
        color: '#f5f5f5',
        gradient: {
          type: 'radial',
          rotation: 0,
          colorStops: [
            { offset: 0, color: '#f5f5f5' },
            { offset: 1, color: '#e0e0e0' }
          ]
        }
      }
    }
  }
];

async function generateComparison() {
  console.log('Generating QR code comparison...\n');
  
  for (const config of testConfigs) {
    console.log(`Testing: ${config.name}`);
    
    try {
      // Generate with @loskir/styled-qr-code-node
      const nodeQr = new QRCodeCanvas(config.options);
      
      const nodeSvg = await nodeQr.toDataUrl('svg');
      // Remove data URL prefix to get raw SVG
      const nodeSvgRaw = nodeSvg.replace('data:image/svg+xml;base64,', '');
      const nodeSvgBuffer = Buffer.from(nodeSvgRaw, 'base64');
      
      // Save Node.js version
      writeFileSync(join(OUTPUT_DIR, `${config.name}-node.svg`), nodeSvgBuffer);
      console.log(`  ✓ Node.js: ${nodeSvgBuffer.length} bytes`);
      
    } catch (error) {
      console.log(`  ✗ Node.js error: ${error.message}`);
    }
    
    try {
      // Generate with our Rust implementation (basic SVG for now)
      const rustSvg = await generateQRSvg(config.options.data, {
        width: config.options.width,
        height: config.options.height,
        margin: config.options.margin,
        color: {
          dark: config.options.dotsOptions.color || '#000000',
          light: '#FFFFFF'
        }
      });
      
      // Save Rust version
      writeFileSync(join(OUTPUT_DIR, `${config.name}-rust.svg`), rustSvg);
      console.log(`  ✓ Rust: ${rustSvg.length} bytes`);
      
    } catch (error) {
      console.log(`  ✗ Rust error: ${error.message}`);
    }
    
    console.log('');
  }
  
  console.log(`✓ Comparison complete! Check ${OUTPUT_DIR}/ for SVG files.`);
  console.log('\nNote: The styled SVG options are not yet exposed in the TypeScript API.');
  console.log('To compare styled output, check the Rust example:');
  console.log('  cargo run -p fast-qr-core --example styled_svg');
}

generateComparison().catch(console.error);
