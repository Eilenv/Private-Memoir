/**
 * Demo Database Seeding for Docker Startup
 * Called by docker-start.sh when DEMO_MODE=true
 */
const path = require('path');

async function initDemoDatabase() {
    console.log('[DemoSeed] Initializing demo database...');

    try {
        const { initDemoDatabase: seedFunc } = require('./database/seed');
        await seedFunc();
        console.log('[DemoSeed] Demo database initialized successfully');
    } catch (err) {
        console.error('[DemoSeed] Error initializing demo database:', err.message);
        throw err;
    }
}

// Export for docker-start.sh
module.exports = { initDemoDatabase };

// Run if executed directly
if (require.main === module) {
    initDemoDatabase()
        .then(() => {
            console.log('[DemoSeed] Demo data setup complete');
            process.exit(0);
        })
        .catch(err => {
            console.error('[DemoSeed] Failed:', err.message);
            process.exit(1);
        });
}
