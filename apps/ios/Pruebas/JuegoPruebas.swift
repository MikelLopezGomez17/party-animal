import StoreKit
import StoreKitTest
import WebKit
import XCTest
@testable import CoCoParty

/// El juego de verdad dentro de la app: que arranque, que tenga todo lo que necesita y que hable con las compras.
@MainActor final class JuegoPruebas: XCTestCase {
    private var p: Pantalla { (UIApplication.shared.connectedScenes.first as! UIWindowScene).windows.first!.rootViewController as! Pantalla }

    private func espera(_ s: Double, _ q: String, _ si: () async -> Bool) async {
        let fin = Date().addingTimeInterval(s)
        while Date() < fin { if await si() { return }; try? await Task.sleep(nanoseconds: 300_000_000) }
        XCTFail("No llega: " + q)
    }
    private func js(_ t: String) async -> Any? { try? await p.web.callAsyncJavaScript(t, arguments: [:], in: nil, contentWorld: .page) }
    private func foto(_ n: String) async {
        try? await Task.sleep(nanoseconds: 900_000_000)
        let d = "/tmp/coco-fotos"; try? FileManager.default.createDirectory(atPath: d, withIntermediateDirectories: true)
        if let i = try? await p.web.takeSnapshot(configuration: nil), let x = i.jpegData(compressionQuality: 0.6) { try? x.write(to: URL(fileURLWithPath: "\(d)/\(UIDevice.current.userInterfaceIdiom == .pad ? "ipad" : "iphone")-\(n).jpg")) }
    }
    private func arranca() async { await espera(90, "el juego") { p.arrancado }; await espera(20, "el menú") { await js("return !!document.querySelector('#home.on')") as? Bool == true } }

    func test1ElJuegoArranca() async {
        await arranca()
        let d = await js("""
        const k='prueba'+Date.now();localStorage.setItem(k,'1');const ls=localStorage.getItem(k);localStorage.removeItem(k);
        const db=await new Promise((r)=>{const q=indexedDB.open('prueba');q.onsuccess=()=>r(true);q.onerror=()=>r(false)});
        const h=(await crypto.subtle.digest('SHA-256',new Uint8Array(3))).byteLength;
        return {origen:location.origin,seguro:isSecureContext,ls,db,h,camara:!!navigator.mediaDevices?.getUserMedia,gl:!!document.createElement('canvas').getContext('webgl2'),fuente:document.fonts.check('20px "Lilita One"'),version:document.querySelector('#pver').textContent,app:PAApp.version(),vibra:navigator.vibrate([10,20,30]),permiso:PATienda.cambiaPermiso(),movimiento:typeof DeviceMotionEvent.requestPermission,lengua:CCi.lang}
        """) as? [String: Any] ?? [:]
        print("DATOS", d)
        XCTAssertEqual(d["origen"] as? String, "cocojuego://localhost")
        for c in ["seguro", "db", "camara", "gl", "fuente", "vibra"] { XCTAssertEqual(d[c] as? Bool, true, c) }
        XCTAssertEqual(d["ls"] as? String, "1"); XCTAssertEqual(d["h"] as? Int, 32); XCTAssertEqual(d["app"] as? Int, 100)
        await foto("1inicio")
    }

    func test2GuardaUnaVersion() async {
        await arranca()
        let r = await js("PAApp.empieza(9999);const a=PAApp.pon(9999,'index.html',btoa('hola')),b=PAApp.copia(9999,'main.js'),c=PAApp.pon(9999,'../fuera.js',btoa('x')),d=PAApp.activa(9999);return [a,b,c,d]") as? [Bool]
        XCTAssertEqual(r, [true, true, false, false])   // a medias no se activa
    }

    func test3ComprarElPack() async throws {
        let t = try SKTestSession(configurationFileNamed: "Tienda")
        t.resetToDefaultState(); t.clearTransactions(); t.disableDialogs = true
        // Los simuladores de iOS 26.3 a 26.5 no cargan la tienda de prueba (fallo de Apple): ahí no se puede probar
        let hay = try await Product.products(for: ["juego_completo"])
        if hay.isEmpty, #available(iOS 26.3, *) { throw XCTSkip("Este simulador no deja probar compras") }
        await arranca()
        _ = await js("document.querySelector('#bHomeSet').click();document.querySelector('#bPack').click()")
        await espera(20, "el precio") { await js("return __app.some((x)=>x.q==='precio'&&/2[.,]99/.test(x.precio))") as? Bool == true }
        await foto("2pack")
        _ = await js("document.querySelector('[data-pk=compra]').click()")
        await espera(75, "el recibo") { await js("return __app.some((x)=>x.q==='recibo'&&x.nuevo&&x.tienda==='apple'&&x.recibo.split('.').length===3)") as? Bool == true }
        _ = await js("__app.length=0;PATienda.tienda('mira')")
        await espera(20, "la compra guardada") { await js("return __app.some((x)=>x.q==='recibo'&&!x.nuevo)") as? Bool == true }
        await foto("3comprado")
        _ = await js("document.querySelector('[data-pk=x]').click();document.querySelector('#optX').click()")
    }

    // ---------- Jugar de verdad ----------
    // Lo que se hace dentro del juego. Se puede ensayar antes en cualquier navegador: son los mismos toques que daría una persona.
    /// Las salas no hacen falta con bots: así la prueba no deja nada en la base de datos del juego.
    private let sinRed = """
    window.WebSocket=function(){throw new Error('sin red')};window.fetch=()=>Promise.reject(new Error('sin red'));window.espera=(f,t=20000)=>new Promise((r)=>{const d=Date.now()+t,x=()=>{const v=f();if(v||Date.now()>d)r(!!v);else setTimeout(x,150)};x()});window.un=(q)=>document.querySelector(q);window.pausita=(t)=>new Promise((r)=>setTimeout(r,t));return true
    """
    private let tablero = """
    un('#bPlay').click();await pausita(500);un('#bHost').click();await pausita(1200);for(let i=0;i<3;i++){un('#botp').click();await pausita(150)}un('#bStart').click();return await espera(()=>un('#game.on'))
    """
    private let sal = """
    un('#bMenu').click();await pausita(300);un('#bQuitYes').click();return await espera(()=>un('#home.on'))
    """
    private let juega = """
    if(!un('#train.on')){un('#bPlay').click();await pausita(500);un('#bTrain').click();await pausita(500);un('[data-us=aqui]').click();await pausita(500)}
    un('[data-tr='+id+']').click();await pausita(400);un('#trgo').click();return await espera(()=>document.body.classList.contains('entre')&&un('#game.on'))
    """
    private let deja = """
    un('#trsal').click();await pausita(400);un('#pauSal').click();const bien=await espera(()=>un('#train.on'));await pausita(900);document.querySelectorAll('.over.on [data-x]').forEach((e)=>e.click());await pausita(300);return bien
    """
    /// Cuántas veces por segundo se dibuja y si el 3D sigue vivo.
    private let mide = """
    const t0=performance.now();let n=0;await new Promise((r)=>{const f=()=>{n++;performance.now()-t0<2500?requestAnimationFrame(f):r()};requestAnimationFrame(f)});
    const c=[...document.querySelectorAll('canvas')].filter((x)=>x.clientWidth>200&&x.clientHeight>200);return {porSegundo:Math.round(n*1000/(performance.now()-t0)),lienzos:c.length,ancho:innerWidth,alto:innerHeight}
    """
    private func js(_ t: String, _ a: [String: Any]) async -> Any? { try? await p.web.callAsyncJavaScript(t, arguments: a, in: nil, contentWorld: .page) }

    func test4JugarDeVerdad() async {
        await arranca()
        _ = await js(sinRed)
        let t = await js(tablero) as? Bool; XCTAssertEqual(t, true, "el tablero")
        try? await Task.sleep(nanoseconds: 14_000_000_000)
        print("DATOS tablero", await js(mide) ?? "nada")
        await foto("4tablero")
        let s = await js(sal) as? Bool; XCTAssertEqual(s, true, "salir del tablero")
        for id in ["lava", "museo", "remo", "comba", "chef"] {
            let e = await js(juega, ["id": id]) as? Bool; XCTAssertEqual(e, true, id)
            try? await Task.sleep(nanoseconds: 11_000_000_000)
            let d = await js(mide) as? [String: Any]; print("DATOS", id, d ?? "nada")
            XCTAssertNotNil(d, id); XCTAssertEqual((d?["lienzos"] as? Int ?? 0) > 0, true, id)
            await foto("5-" + id)
            let f = await js(deja) as? Bool; XCTAssertEqual(f, true, "salir de " + id)
        }
    }
}
