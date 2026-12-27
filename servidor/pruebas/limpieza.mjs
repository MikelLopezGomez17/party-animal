// Prueba la limpieza de cada madrugada y el freno de gasto (con los emuladores en marcha).
Object.assign(process.env, { FIREBASE_DATABASE_EMULATOR_HOST: '127.0.0.1:9000', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', GCLOUD_PROJECT: 'demo-pa', FIREBASE_CONFIG: '{"projectId":"demo-pa","databaseURL":"http://127.0.0.1:9000/?ns=demo-pa"}' });
const { db, auth, lee } = await import('../lib/base.js'), { limpia, frena } = await import('../lib/limpieza.js');
const H = 36e5, t = Date.now(); let mal = 0; const es = (q, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) { mal++; console.log('MAL', q, a, b); } };
await db.ref().update({ 'cod/VIEJ4': { u: 'pantA', k: 'x', t: t - 30 * H }, 'cod/NUEV4': { u: 'pantB', k: 'x', t: t - H }, 'sala/pantA': { cod: 'VIEJ4' }, 'sala/pantB': { cod: 'NUEV4' }, 'int/a': { c: 'X', i: t - 30 * H, n: 1 }, 'int/b': { c: 'X', i: t, n: 1 }, 'pas/12345': { t: t - 2 * H }, 'rec/a': { i: 'x', x: 'y' }, 'prestado/v': { de: 'x', h: t - 1 }, 'prestado/w': { de: 'x', h: t + H } });
await limpia(t);
es('salas', [await lee('cod/VIEJ4'), await lee('sala/pantA'), !!await lee('cod/NUEV4'), !!await lee('sala/pantB')], [null, null, true, true]);
es('sueltos', [await lee('int/a'), !!await lee('int/b'), await lee('pas/12345'), await lee('rec'), await lee('prestado/v'), !!await lee('prestado/w')], [null, true, null, null, null, true]);
const a = await auth.createUser({}), p = await auth.createUser({}), c = await auth.createUser({ email: `z${t}@prueba.es` }); await db.ref('pack/' + p.uid).set({ c: 'g', t });
await limpia(t + 70 * 24 * H);
const vive = (u) => auth.getUser(u).then(() => true, () => false); es('anónimos viejos', [await vive(a.uid), await vive(p.uid), await vive(c.uid)], [false, true, true]);
let n = 0; const corta = async () => { n++; };
es('freno', [await frena({ costAmount: 3, budgetAmount: 10 }, corta), await frena({ costAmount: 10.5, budgetAmount: 10 }, corta), await frena(null, corta), n], [false, true, false, 1]);
console.log(mal ? mal + ' mal' : 'Limpieza y freno: bien'); process.exit(mal ? 1 : 0);
