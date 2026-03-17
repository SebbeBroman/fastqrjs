#!/usr/bin/env bun
/**
 * Script to generate example outputs for README.md
 * Generates SVGs, PNGs, and other outputs from the code examples
 */

import { generateSvg, generatePng } from '../src/index.js';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';

const __dirname = dirname(new URL(import.meta.url).pathname);
const EXAMPLES_DIR = join(__dirname, '..', 'examples');

// Ensure examples directory exists
mkdirSync(EXAMPLES_DIR, { recursive: true });

console.log('Generating example outputs...\n');

// Example 1: Simple SVG (default square modules, black/white)
console.log('1. Generating simple SVG...');
const simpleSvg = await generateSvg('https://fastqrjs.com');
writeFileSync(join(EXAMPLES_DIR, 'simple.svg'), simpleSvg);
console.log('   ✓ examples/simple.svg\n');

// Example 2: Basic styling (colors and shapes)
console.log('2. Generating styled SVG (rounded, colored)...');
const styledSvg = await generateSvg('https://fastqrjs.com', {
  shape: 'rounded',
  color: { dark: '#1a73e8', light: '#f8f9fa' },
  margin: 4
});
writeFileSync(join(EXAMPLES_DIR, 'styled-rounded.svg'), styledSvg);
console.log('   ✓ examples/styled-rounded.svg\n');

// Example 3: Advanced styling (gradients, custom corners)
console.log('3. Generating fancy SVG (gradient, custom corners)...');
const fancySvg = await generateSvg('https://fastqrjs.com', {
  width: 400,
  dots: {
    type: 'rounded',
    color: { 
      type: 'linear', 
      rotation: 45, 
      colorStops: [
        { offset: 0, color: '#FF6B6B' },
        { offset: 1, color: '#4ECDC4' }
      ]
    }
  },
  cornersSquare: { 
    type: 'dot', 
    color: '#e74c3c' 
  },
  background: {
    color: '#ffffff',
    round: 0.1
  }
});
writeFileSync(join(EXAMPLES_DIR, 'fancy-gradient.svg'), fancySvg);
console.log('   ✓ examples/fancy-gradient.svg\n');

// Example 4: Different shapes showcase
console.log('4. Generating shape variations...');

// Square
const squareSvg = await generateSvg('https://fastqrjs.com', {
  shape: 'square',
  color: { dark: '#2c3e50', light: '#ecf0f1' }
});
writeFileSync(join(EXAMPLES_DIR, 'shape-square.svg'), squareSvg);

// Circle
const circleSvg = await generateSvg('https://fastqrjs.com', {
  shape: 'circle',
  color: { dark: '#8e44ad', light: '#f5eef8' }
});
writeFileSync(join(EXAMPLES_DIR, 'shape-circle.svg'), circleSvg);

// Rounded
const roundedSvg = await generateSvg('https://fastqrjs.com', {
  shape: 'rounded',
  color: { dark: '#27ae60', light: '#eafaf1' }
});
writeFileSync(join(EXAMPLES_DIR, 'shape-rounded.svg'), roundedSvg);
console.log('   ✓ examples/shape-square.svg');
console.log('   ✓ examples/shape-circle.svg');
console.log('   ✓ examples/shape-rounded.svg\n');

// Example 5: Advanced dot types
console.log('5. Generating advanced dot type examples...');

// Square-rounded dots
const squareRoundedSvg = await generateSvg('https://fastqrjs.com', {
  width: 300,
  dots: { type: 'square-rounded', color: '#3498db' },
  cornersSquare: { type: 'rounded', color: '#2980b9' }
});
writeFileSync(join(EXAMPLES_DIR, 'dots-square-rounded.svg'), squareRoundedSvg);

// Dots style
const dotsSvg = await generateSvg('https://fastqrjs.com', {
  width: 300,
  dots: { type: 'dots', color: '#e67e22' },
  cornersSquare: { type: 'dot', color: '#d35400' }
});
writeFileSync(join(EXAMPLES_DIR, 'dots-dots.svg'), dotsSvg);

// Radial gradient
const radialGradientSvg = await generateSvg('https://fastqrjs.com', {
  width: 400,
  dots: {
    type: 'rounded',
    color: { 
      type: 'radial', 
      colorStops: [
        { offset: 0, color: '#FF6B6B' },
        { offset: 0.5, color: '#FFE66D' },
        { offset: 1, color: '#4ECDC4' }
      ]
    }
  },
  cornersSquare: { type: 'rounded', color: '#2c3e50' }
});
writeFileSync(join(EXAMPLES_DIR, 'gradient-radial.svg'), radialGradientSvg);
console.log('   ✓ examples/dots-square-rounded.svg');
console.log('   ✓ examples/dots-dots.svg');
console.log('   ✓ examples/gradient-radial.svg\n');

// Example 6: PNG scale variations
console.log('6. Generating PNG scale variations...');
const pngScale1 = await generatePng('https://fastqrjs.com', { scale: 1 });
const pngScale5 = await generatePng('https://fastqrjs.com', { scale: 5 });

writeFileSync(join(EXAMPLES_DIR, 'scale-1.png'), Buffer.from(pngScale1));
writeFileSync(join(EXAMPLES_DIR, 'scale-5.png'), Buffer.from(pngScale5));
console.log('   ✓ examples/scale-1.png (29×29px)');
console.log('   ✓ examples/scale-5.png (145×145px)\n');

console.log('✅ All examples generated successfully!');
console.log(`\n📁 Output directory: ${EXAMPLES_DIR}`);
console.log('\nNext steps:');
console.log('1. Commit the generated examples to the repository');
console.log('2. Update README.md to reference these files');
