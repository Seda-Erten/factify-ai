'use client'

import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

/* ── City database ── */
export interface CityData {
    name: string; country: string; claim: string
    verdict: 'DOĞRULANDI' | 'YANILTICI' | 'İNCELENİYOR'
    source: string; time: string; lat: number; lon: number
}

export const CITIES: CityData[] = [
    { name: 'Londra',     country: 'Birleşik Krallık', lat:  51.5, lon:  -0.1, verdict: 'DOĞRULANDI',  claim: 'Hükümet ekonomi açıklaması bağımsız kaynaklarca doğrulandı.',       source: 'BBC / Reuters',    time: '06:14' },
    { name: 'New York',   country: 'ABD',              lat:  40.7, lon: -74.0, verdict: 'YANILTICI',   claim: 'İşsizlik istatistiklerinde sistematik veri tahrifi tespit edildi.',  source: 'AP Factcheck',     time: '04:52' },
    { name: 'İstanbul',   country: 'Türkiye',          lat:  41.0, lon:  28.9, verdict: 'İNCELENİYOR', claim: 'Ekonomi politikası iddiası çapraz kaynak analizinde.',              source: 'FactCheck TR',     time: '07:30' },
    { name: 'Tokyo',      country: 'Japonya',          lat:  35.7, lon: 139.7, verdict: 'DOĞRULANDI',  claim: 'Teknoloji yatırım raporu NHK ve AFP tarafından onaylandı.',         source: 'NHK / AFP',        time: '03:19' },
    { name: 'Paris',      country: 'Fransa',           lat:  48.8, lon:   2.3, verdict: 'YANILTICI',   claim: 'Yayımlanan iklim raporu seçici veri kullanımıyla çarpıtılmış.',     source: 'Le Monde',         time: '05:08' },
    { name: 'Singapur',   country: 'Singapur',         lat:   1.3, lon: 103.8, verdict: 'DOĞRULANDI',  claim: 'Sağlık politikası verileri WHO tarafından doğrulandı.',             source: 'Reuters / WHO',    time: '02:44' },
    { name: 'Cape Town',  country: 'Güney Afrika',     lat: -33.9, lon:  18.4, verdict: 'İNCELENİYOR', claim: 'Siyasi açıklama kaynak belirsizliği nedeniyle sorgulanıyor.',        source: 'FactCheck Africa', time: '08:01' },
    { name: 'Moskova',    country: 'Rusya',            lat:  55.7, lon:  37.6, verdict: 'YANILTICI',   claim: 'Devlet medyası haberi bağımsız doğrulamada yanlış çıktı.',          source: 'Reuters',          time: '01:33' },
    { name: 'Meksiko',    country: 'Meksika',          lat:  19.4, lon: -99.1, verdict: 'İNCELENİYOR', claim: 'GSYİH büyüme istatistikleri doğrulama kuyruğunda.',                 source: 'AP',               time: '09:12' },
    { name: 'São Paulo',  country: 'Brezilya',         lat: -23.5, lon: -46.6, verdict: 'DOĞRULANDI',  claim: 'Amazon ormansızlaşma raporu Nature dergisinde doğrulandı.',         source: 'Nature / AFP',     time: '04:22' },
    { name: 'Şangay',     country: 'Çin',              lat:  31.2, lon: 121.5, verdict: 'YANILTICI',   claim: 'Ticaret dengesi verisi gerçek rakamlarla çelişiyor.',                source: 'WSJ',              time: '00:47' },
    { name: 'Yeni Delhi', country: 'Hindistan',        lat:  28.6, lon:  77.2, verdict: 'İNCELENİYOR', claim: 'Hükümet nüfus projeksiyonu bağımsız analizde sorgulanıyor.',        source: 'FactCheck India',  time: '06:55' },
    
    // YENİ EKLENEN ŞEHİRLER (AĞ YOĞUNLUĞU İÇİN)
    { name: 'Berlin',     country: 'Almanya',          lat:  52.5, lon:  13.4, verdict: 'DOĞRULANDI',  claim: 'Sanayi üretim endeksi Avrupa Merkez Bankası verileriyle eşleşti.',    source: 'DW News',          time: '09:44' },
    { name: 'Sidney',     country: 'Avustralya',       lat: -33.8, lon: 151.2, verdict: 'YANILTICI',   claim: 'İklim anlaşması karbon salınım iddiaları asılsız çıktı.',             source: 'ABC Verify',       time: '02:11' },
    { name: 'Dubai',      country: 'BAE',              lat:  25.2, lon:  55.3, verdict: 'İNCELENİYOR', claim: 'Enerji ticareti hacim raporu doğrulama kuyruğunda.',                  source: 'Al Jazeera',       time: '08:50' },
    { name: 'Buenos Aires',country: 'Arjantin',        lat: -34.6, lon: -58.4, verdict: 'DOĞRULANDI',  claim: 'Enflasyon yavaşlama verisi bağımsız enstitülerce onaylandı.',         source: 'Télam FactCheck',  time: '15:15' },
    { name: 'Seul',       country: 'Güney Kore',       lat:  37.5, lon: 126.9, verdict: 'İNCELENİYOR', claim: 'Yarı iletken ihracat projeksiyonlarında veri uyuşmazlığı tespiti.',     source: 'Yonhap Check',     time: '05:30' },
    { name: 'Johannesburg',country: 'Güney Afrika',    lat: -26.2, lon:  28.0, verdict: 'YANILTICI',   claim: 'Bölgesel madencilik üretim iddiaları abartılı bulunmuştur.',          source: 'Africa Check',     time: '11:22' },
    { name: 'Toronto',    country: 'Kanada',           lat:  43.7, lon: -79.4, verdict: 'DOĞRULANDI',  claim: 'Federal istihdam verilerindeki revizyon tutarlı.',                    source: 'CBC / Reuters',    time: '10:05' },
    { name: 'Mumbai',     country: 'Hindistan',        lat:  19.0, lon:  72.8, verdict: 'İNCELENİYOR', claim: 'Borsa manipülasyonu iddiası sistem loglarıyla analiz ediliyor.',      source: 'FactCheck IN',     time: '13:40' },
    { name: 'Roma',       country: 'İtalya',           lat:  41.9, lon:  12.5, verdict: 'DOĞRULANDI',  claim: 'Uluslararası turizm gelirleri açıklaması doğrulandı.',                source: 'ANSA Data',        time: '10:10' },
    { name: 'Lagos',      country: 'Nijerya',          lat:   6.5, lon:   3.3, verdict: 'YANILTICI',   claim: 'Seçim süreci dijital dezenformasyon analizi sonuçları sahte.',        source: 'Dubawa',           time: '07:55' },
    { name: 'Riyad',      country: 'Suudi Arabistan',  lat:  24.7, lon:  46.7, verdict: 'DOĞRULANDI',  claim: 'Mega proje yatırım kalemleri bağımsız denetimden geçti.',             source: 'Arab News Check',  time: '14:20' },
]

const VERDICT_COLOR: Record<string, number> = {
    'DOĞRULANDI':  0x4ade80,
    'YANILTICI':   0xf87171,
    'İNCELENİYOR': 0xfbbf24,
}

function latLonToVec3(lat: number, lon: number, r: number): THREE.Vector3 {
    const phi   = (90 - lat)  * (Math.PI / 180)
    const theta = (lon + 180) * (Math.PI / 180)
    return new THREE.Vector3(
        -r * Math.sin(phi) * Math.cos(theta),
         r * Math.cos(phi),
         r * Math.sin(phi) * Math.sin(theta)
    )
}

export default function HeroScene() {
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!containerRef.current) return
        const W = containerRef.current.clientWidth  || window.innerWidth
        const H = containerRef.current.clientHeight || window.innerHeight

        /* ── Renderer ── */
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
        renderer.setSize(W, H)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        // Use neutral tone mapping so texture colors appear as-is
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.6
        containerRef.current.appendChild(renderer.domElement)

        /* ── Scene & Camera ── */
        const scene  = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 5000)
        // Kamera ekranın merkezine (0, 0, 0) baksın ki objeleri sağa kaydırdığımızda gerçekten ekranın sağında kalsınlar.
        camera.position.set(0, 0, 520)
        camera.lookAt(60, 0, 0) 

        /* ── Lighting — tuned for NASA Blue Marble texture ── */
        // Ambient: slight blue-space ambient so dark side looks alive
        scene.add(new THREE.AmbientLight(0x1a2a4a, 1.4))

        // Soft ivory light from top left
        const blushLight = new THREE.DirectionalLight(0xFFFDF0, 3.5)
        blushLight.position.set(-280, 220, 340)
        scene.add(blushLight)

        // Soft gold light from bottom right
        const azureLight = new THREE.DirectionalLight(0xE8CE90, 2.0)
        azureLight.position.set(300, -80, -200)
        scene.add(azureLight)

        /* ── Stars ── */
        const sp = new Float32Array(4000 * 3)
        for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * 8000
        const sg = new THREE.BufferGeometry()
        sg.setAttribute('position', new THREE.BufferAttribute(sp, 3))
        scene.add(new THREE.Points(sg, new THREE.PointsMaterial({
            color: 0xffffff, size: 0.45, transparent: true, opacity: 0.7, sizeAttenuation: true
        })))

        /* ── Earth group ── */
        const earthGroup = new THREE.Group()
        // Grubu çok daha sağa kaydır ve minicik aşağı indir (hassas ayar)
        earthGroup.position.x = 250
        earthGroup.position.y = -10
        scene.add(earthGroup)

        const RADIUS = 148
        const loader = new THREE.TextureLoader()

        /* ── Earth — real NASA texture ── */
        // Use locally served texture (downloaded to public/textures/)
        const earthTex = loader.load('/textures/earth.jpg', (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
        })
        earthTex.colorSpace = THREE.SRGBColorSpace

        // MeshStandardMaterial gives more physically correct look
        const earthMat = new THREE.MeshStandardMaterial({
            map:         earthTex,
            roughness:   0.75,
            metalness:   0.08,
            emissive:    new THREE.Color(0x0a1530),  // subtle blue glow on dark side
            emissiveIntensity: 0.22,
        })
        const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 96, 96), earthMat)
        earthGroup.add(earthMesh)

        /* ── Clouds ── */
        const cloudTex = loader.load('/textures/clouds.png')
        cloudTex.colorSpace = THREE.SRGBColorSpace
        const cloudMat = new THREE.MeshStandardMaterial({
            alphaMap:    cloudTex,
            transparent: true,
            opacity:     0.05,
            roughness:   1.0,
            metalness:   0.0,
            depthWrite:  false,
        })
        const cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS + 2.2, 72, 72), cloudMat)
        earthGroup.add(cloudMesh)

        /* ── Atmosphere glow ── */
        earthGroup.add(new THREE.Mesh(
            new THREE.SphereGeometry(RADIUS + 10, 64, 64),
            new THREE.ShaderMaterial({
                vertexShader:   `varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
                fragmentShader: `varying vec3 vN;void main(){float i=pow(.72-dot(vN,vec3(0.,0.,1.)),3.5);gl_FragColor=vec4(.25,.55,1.,1.)*i*.65;}`,
                blending: THREE.AdditiveBlending, side: THREE.FrontSide, transparent: true, depthWrite: false,
            })
        ))
        // Outer rim halo
        earthGroup.add(new THREE.Mesh(
            new THREE.SphereGeometry(RADIUS + 22, 64, 64),
            new THREE.ShaderMaterial({
                vertexShader:   `varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
                fragmentShader: `varying vec3 vN;void main(){float i=pow(.50-dot(vN,vec3(0.,0.,1.)),4.5);gl_FragColor=vec4(.1,.3,.8,1.)*i*.4;}`,
                blending: THREE.AdditiveBlending, side: THREE.BackSide, transparent: true, depthWrite: false,
            })
        ))

        /* ── Imaginary Rotation Axis (Görünürlük Kökten Çözüldü) ── */
        const axisHeight = RADIUS * 2.8
        const axisGeo = new THREE.CylinderGeometry(0.4, 0.4, axisHeight, 8)
        const axisMat = new THREE.MeshBasicMaterial({
            color: 0xB59954, // Daha koyu/doygun altın
            transparent: true, 
            opacity: 0.35, 
            depthWrite: false
        })
        const axisMesh = new THREE.Mesh(axisGeo, axisMat)
        earthGroup.add(axisMesh)

        // Pole Markers (Glow - Daha Belirgin)
        const poleGeo = new THREE.SphereGeometry(2.0, 16, 16)
        const poleMat = new THREE.MeshBasicMaterial({ 
            color: 0xB59954, 
            transparent: true, 
            opacity: 0.6,
            depthWrite: false 
        })
        const northPole = new THREE.Mesh(poleGeo, poleMat)
        northPole.position.y = RADIUS + 1.5
        const southPole = new THREE.Mesh(poleGeo, poleMat)
        southPole.position.y = -(RADIUS + 1.5)
        earthGroup.add(northPole, southPole)

        /* ─────────────────────────────────────────────
           City Markers — professional radar/sonar style
        ───────────────────────────────────────────── */
        interface MarkerSet { inner: THREE.Mesh; hitbox: THREE.Mesh; ringStatic: THREE.Mesh; ripples: THREE.Mesh[]; crosshair: THREE.Group; idx: number }
        const markers: MarkerSet[] = []

            CITIES.forEach((city, idx) => {
            const pos    = latLonToVec3(city.lat, city.lon, RADIUS + 1.2)
            const normal = pos.clone().normalize()
            const col    = VERDICT_COLOR[city.verdict]

            // 1. Central High-Tech Dot (Büyütüldü)
            const inner = new THREE.Mesh(
                new THREE.SphereGeometry(1.6, 16, 16),
                new THREE.MeshBasicMaterial({ color: col })
            )
            inner.position.copy(pos)
            inner.userData = { cityIdx: idx }
            earthGroup.add(inner)

            // Hitbox (Tıklamayı Kolaylaştıran Görünmez Küre)
            const hitbox = new THREE.Mesh(
                new THREE.SphereGeometry(10, 8, 8),
                new THREE.MeshBasicMaterial({ visible: false })
            )
            hitbox.position.copy(pos)
            hitbox.userData = { cityIdx: idx }
            earthGroup.add(hitbox)

            // 2. Sharp Static Frame (Genişletildi)
            const ringStatic = new THREE.Mesh(
                new THREE.RingGeometry(3.5, 4.2, 32),
                new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
            )
            ringStatic.position.copy(pos)
            ringStatic.lookAt(pos.clone().add(normal))
            earthGroup.add(ringStatic)

            //  triple ripple range
            const ripples: THREE.Mesh[] = []
            for (let i = 0; i < 3; i++) {
                const r = new THREE.Mesh(
                    new THREE.RingGeometry(4.5, 5.0, 32),
                    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
                )
                r.position.copy(pos)
                r.lookAt(pos.clone().add(normal))
                r.userData = { offset: i * 0.33 }
                earthGroup.add(r)
                ripples.push(r)
            }

            // 4. Crosshair (+) (Büyütüldü)
            const crosshair = new THREE.Group()
            const lineMat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.4 })
            
            const g1 = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4, 0, 0), new THREE.Vector3(4, 0, 0)])
            const l1 = new THREE.Line(g1, lineMat)
            const g2 = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -4, 0), new THREE.Vector3(0, 4, 0)])
            const l2 = new THREE.Line(g2, lineMat)
            
            crosshair.add(l1, l2)
            crosshair.position.copy(pos)
            crosshair.lookAt(pos.clone().add(normal))
            earthGroup.add(crosshair)

            markers.push({ inner, hitbox, ringStatic, ripples, crosshair, idx })
        })

        /* ── Arc connections & data traffic ── */
        interface ArcData { curve: THREE.QuadraticBezierCurve3; traffic: THREE.Mesh; t: number; speed: number }
        const arcItems: ArcData[] = []
        // ÇOK DAHA FAZLA BAĞLANTI (AĞ YOĞUNLUĞU İÇİN)
        const arcs: [number, number][] = [
            // Ana hatlar
            [0,1],[0,4],[1,2],[2,3],[3,5],[4,7],[6,2],[11,2],[8,1],[9,10],
            // Yeni eklentilerle yoğunluk
            [1, 18], [0, 12], [12, 7], [16, 3], [5, 13], [14, 11], [15, 6], [17, 14],
            [19, 11], [2, 20], [20, 12], [21, 6], [22, 14], [22, 2], [13, 5], [18, 8],
            [4, 20], [10, 3], [1, 9], [9, 15], [0, 2], [1, 15], [7, 10], [16, 5]
        ]

        arcs.forEach(([a, b]) => {
            const va  = latLonToVec3(CITIES[a].lat, CITIES[a].lon, RADIUS)
            const vb  = latLonToVec3(CITIES[b].lat, CITIES[b].lon, RADIUS)
            const mid = va.clone().add(vb).multiplyScalar(0.5)
            mid.normalize().multiplyScalar(RADIUS + va.distanceTo(vb) * 0.42)
            
            const curve = new THREE.QuadraticBezierCurve3(va, mid, vb)
            earthGroup.add(new THREE.Line(
                new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)),
                new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.38 })
            ))

            // Travelling traffic particle
            const traffic = new THREE.Mesh(
                new THREE.SphereGeometry(0.7, 8, 8),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending })
            )
            earthGroup.add(traffic)
            arcItems.push({
                curve, traffic, t: Math.random(), speed: 0.0015 + Math.random() * 0.002
            })
        })

        /* ── Satellite ── */
        const satellite = new THREE.Mesh(
            new THREE.SphereGeometry(2.2, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0x93c5fd })
        )
        earthGroup.add(satellite)

        /* ─────────────────────────────────────────────
           Drag-to-rotate — mouse / momentum
        ───────────────────────────────────────────── */
        let isDragging = false, dragDist = 0
        let prevX = 0, prevY = 0
        let rotY = 0.4, rotX = 0.05
        let velX = 0, velY = 0

        const onMouseDown = (e: MouseEvent) => {
            isDragging = true; dragDist = 0
            prevX = e.clientX; prevY = e.clientY
            renderer.domElement.style.cursor = 'grabbing'
        }
        const onDrag = (e: MouseEvent) => {
            if (!isDragging) return
            const dx = e.clientX - prevX, dy = e.clientY - prevY
            dragDist += Math.abs(dx) + Math.abs(dy)
            velX = dx * 0.0055; velY = dy * 0.0038
            rotY += velX; rotX += velY
            rotX = Math.max(-Math.PI * 0.40, Math.min(Math.PI * 0.40, rotX))
            prevX = e.clientX; prevY = e.clientY
        }
        const onMouseUp = () => {
            isDragging = false
            renderer.domElement.style.cursor = 'grab'
        }

        /* ── Raycaster ── */
        const raycaster = new THREE.Raycaster()
        const mouse2 = new THREE.Vector2(-999, -999)
        let hoveredIdx = -1

        const toMouse = (e: MouseEvent) => {
            const rect = containerRef.current!.getBoundingClientRect()
            mouse2.x =  ((e.clientX - rect.left) / rect.width)  * 2 - 1
            mouse2.y = -((e.clientY - rect.top)  / rect.height) * 2 + 1
        }
        const onHover = (e: MouseEvent) => {
            toMouse(e)
            raycaster.setFromCamera(mouse2, camera)
            const hits = raycaster.intersectObjects(markers.map(m => m.hitbox))
            if (hits.length > 0) {
                hoveredIdx = (hits[0].object as THREE.Mesh).userData.cityIdx as number
                if (!isDragging) renderer.domElement.style.cursor = 'pointer'
            } else {
                hoveredIdx = -1
                if (!isDragging) renderer.domElement.style.cursor = 'grab'
            }
        }
        const onClick = (e: MouseEvent) => {
            if (dragDist > 5) return
            toMouse(e)
            raycaster.setFromCamera(mouse2, camera)
            const hits = raycaster.intersectObjects(markers.map(m => m.hitbox))
            if (hits.length > 0) {
                const idx = (hits[0].object as THREE.Mesh).userData.cityIdx as number
                console.log('Globe City Clicked:', CITIES[idx].name)
                window.dispatchEvent(new CustomEvent('globeCityClick', {
                    detail: { city: CITIES[idx], x: e.clientX, y: e.clientY }
                }))
            }
        }

        renderer.domElement.addEventListener('mousemove', onHover)
        renderer.domElement.addEventListener('mousedown', onMouseDown)
        renderer.domElement.addEventListener('click', onClick)
        window.addEventListener('mousemove', onDrag)
        window.addEventListener('mouseup', onMouseUp)
        renderer.domElement.style.cursor = 'grab'

        /* ── Animation loop ── */
        let animId: number, t = 0
        const animate = () => {
            animId = requestAnimationFrame(animate)
            t += 0.004

            // Globe rotation: drag + momentum + auto-rotate
            if (!isDragging) {
                velX *= 0.93
                velY *= 0.93
                rotY += 0.00075 + velX
                rotX += velY
                rotX = Math.max(-Math.PI * 0.4, Math.min(Math.PI * 0.4, rotX))
            }
            earthGroup.rotation.y = rotY
            earthGroup.rotation.x = rotX

            // Clouds drift slightly faster
            cloudMesh.rotation.y = rotY + t * 0.00015
            cloudMesh.rotation.x = rotX

            // Satellite
            const sa = t * 0.5
            satellite.position.set(
                Math.cos(sa) * (RADIUS + 40) * 0.9,
                Math.sin(sa * 1.2) * (RADIUS + 40) * 0.48,
                Math.sin(sa) * (RADIUS + 40)
            )

            // Marker & Ripple animations
            const camLocal = camera.position.clone().sub(earthGroup.position)
            markers.forEach(({ inner, ringStatic, ripples, crosshair, idx }) => {
                const isHov = hoveredIdx === idx
                inner.scale.setScalar(THREE.MathUtils.lerp(inner.scale.x, isHov ? 2.5 : 1.0, 0.15))

                const ms = ringStatic.material as THREE.MeshBasicMaterial
                ms.opacity = THREE.MathUtils.lerp(ms.opacity, isHov ? 1.0 : 0.7, 0.12)

                // Ripple Logic
                ripples.forEach((r, ri) => {
                    const rm = r.material as THREE.MeshBasicMaterial
                    const offset = r.userData.offset
                    let progress = (t * 0.8 + offset) % 1.0
                    
                    const scale = 1.0 + progress * 3.5
                    r.scale.setScalar(isHov ? scale * 1.2 : scale)
                    rm.opacity = (1.0 - progress) * (isHov ? 0.6 : 0.3)
                })

                if (crosshair) {
                    crosshair.rotation.z += 0.01 // Subtle rotation
                    crosshair.scale.setScalar(isHov ? 1.4 : 1.0)
                }

                // Always face camera
                ringStatic.lookAt(camLocal)
                crosshair.lookAt(camLocal)
                ripples.forEach(r => r.lookAt(camLocal))
            })

            // Run data traffic
            arcItems.forEach(item => {
                item.t += item.speed
                if (item.t > 1) item.t -= 1
                const pt = item.curve.getPointAt(item.t)
                item.traffic.position.copy(pt)
                // Fade at ends
                ;(item.traffic.material as THREE.Material).opacity = Math.sin(item.t * Math.PI) * 0.9
            })

            renderer.render(scene, camera)
        }
        animate()

        /* ── Resize ── */
        const onResize = () => {
            const w = containerRef.current?.clientWidth  || window.innerWidth
            const h = containerRef.current?.clientHeight || window.innerHeight
            camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h)
        }
        window.addEventListener('resize', onResize)

        return () => {
            renderer.domElement.removeEventListener('mousemove', onHover)
            renderer.domElement.removeEventListener('mousedown', onMouseDown)
            renderer.domElement.removeEventListener('click', onClick)
            window.removeEventListener('mousemove', onDrag)
            window.removeEventListener('mouseup', onMouseUp)
            window.removeEventListener('resize', onResize)
            cancelAnimationFrame(animId)
            renderer.dispose()
            while (containerRef.current?.firstChild)
                containerRef.current.removeChild(containerRef.current.firstChild!)
        }
    }, [])

    return <div ref={containerRef} className="absolute inset-0" style={{ cursor: 'grab' }} />
}
