import {fileURLToPath} from 'node:url';
const config = {testDir:fileURLToPath(new URL('../../../tests/browser',import.meta.url)),fullyParallel:false,retries:0,reporter:'line',outputDir:'/private/tmp/cadence-portfolio-test-results',use:{baseURL:'http://127.0.0.1:3107',browserName:'chromium',headless:true}};
export default config;
