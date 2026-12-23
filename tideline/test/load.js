// Loads sim modules in dependency order into globalThis.TL.
require('../sim/rng.js'); require('../sim/tide.js'); require('../sim/match.js'); require('../sim/core.js');
module.exports = globalThis.TL;
