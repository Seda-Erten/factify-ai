'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function HeroScene() {
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!containerRef.current) return
        const container = containerRef.current

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000)
        camera.position.z = 3.5

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
        renderer.setSize(container.clientWidth, container.clientHeight)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        container.appendChild(renderer.domElement)

        // --- Globe wireframe ---
        const globeGeo = new THREE.IcosahedronGeometry(1.6, 3)
        const globeMat = new THREE.MeshBasicMaterial({
            color: 0x6366F1,
            wireframe: true,
            transparent: true,
            opacity: 0.08,
        })
        const globe = new THREE.Mesh(globeGeo, globeMat)
        scene.add(globe)

        // Inner glow sphere
        const innerGeo = new THREE.IcosahedronGeometry(1.58, 2)
        const innerMat = new THREE.MeshBasicMaterial({
            color: 0x22D3EE,
            wireframe: true,
            transparent: true,
            opacity: 0.03,
        })
        const inner = new THREE.Mesh(innerGeo, innerMat)
        scene.add(inner)

        // --- Particles (nodes on globe) ---
        const nodeCount = 80
        const nodePositions = new Float32Array(nodeCount * 3)
        const nodeColors = new Float32Array(nodeCount * 3)
        const radius = 1.62

        for (let i = 0; i < nodeCount; i++) {
            const theta = Math.random() * Math.PI * 2
            const phi = Math.acos(2 * Math.random() - 1)
            nodePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
            nodePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
            nodePositions[i * 3 + 2] = radius * Math.cos(phi)

            // Random color between indigo and cyan
            const t = Math.random()
            nodeColors[i * 3] = 0.39 * (1 - t) + 0.13 * t     // R
            nodeColors[i * 3 + 1] = 0.4 * (1 - t) + 0.83 * t  // G
            nodeColors[i * 3 + 2] = 0.95 * (1 - t) + 0.93 * t  // B
        }

        const nodeGeo = new THREE.BufferGeometry()
        nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3))
        nodeGeo.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3))

        const nodeMat = new THREE.PointsMaterial({
            size: 0.04,
            vertexColors: true,
            transparent: true,
            opacity: 0.9,
            sizeAttenuation: true,
        })
        const nodes = new THREE.Points(nodeGeo, nodeMat)
        scene.add(nodes)

        // --- Connection lines between nearby nodes ---
        const linePosArr: number[] = []
        const lineColArr: number[] = []
        const threshold = 1.0

        for (let i = 0; i < nodeCount; i++) {
            for (let j = i + 1; j < nodeCount; j++) {
                const dx = nodePositions[i * 3] - nodePositions[j * 3]
                const dy = nodePositions[i * 3 + 1] - nodePositions[j * 3 + 1]
                const dz = nodePositions[i * 3 + 2] - nodePositions[j * 3 + 2]
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
                if (dist < threshold) {
                    linePosArr.push(
                        nodePositions[i * 3], nodePositions[i * 3 + 1], nodePositions[i * 3 + 2],
                        nodePositions[j * 3], nodePositions[j * 3 + 1], nodePositions[j * 3 + 2]
                    )
                    // Gradient from indigo to cyan
                    lineColArr.push(0.39, 0.4, 0.95, 0.13, 0.83, 0.93)
                }
            }
        }

        const lineGeo = new THREE.BufferGeometry()
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePosArr, 3))
        lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColArr, 3))
        const lineMat = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.15,
        })
        const lines = new THREE.LineSegments(lineGeo, lineMat)
        scene.add(lines)

        // --- Floating dust particles ---
        const dustCount = 400
        const dustPos = new Float32Array(dustCount * 3)
        for (let i = 0; i < dustCount; i++) {
            dustPos[i * 3] = (Math.random() - 0.5) * 12
            dustPos[i * 3 + 1] = (Math.random() - 0.5) * 8
            dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8
        }
        const dustGeo = new THREE.BufferGeometry()
        dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
        const dustMat = new THREE.PointsMaterial({
            color: 0x818CF8,
            size: 0.012,
            transparent: true,
            opacity: 0.4,
            sizeAttenuation: true,
        })
        const dust = new THREE.Points(dustGeo, dustMat)
        scene.add(dust)

        // --- Mouse tracking ---
        let mouseX = 0, mouseY = 0
        let targetRotX = 0, targetRotY = 0
        const handleMouseMove = (e: MouseEvent) => {
            mouseX = (e.clientX / window.innerWidth - 0.5) * 2
            mouseY = (e.clientY / window.innerHeight - 0.5) * 2
        }
        window.addEventListener('mousemove', handleMouseMove)

        // --- Animation loop ---
        let animId: number
        let time = 0
        const animate = () => {
            animId = requestAnimationFrame(animate)
            time += 0.005

            // Smooth follow mouse
            targetRotY += (mouseX * 0.3 - targetRotY) * 0.02
            targetRotX += (-mouseY * 0.15 - targetRotX) * 0.02

            globe.rotation.y = time * 0.15 + targetRotY
            globe.rotation.x = targetRotX
            inner.rotation.y = -time * 0.1 + targetRotY
            inner.rotation.x = targetRotX + 0.1
            nodes.rotation.y = time * 0.15 + targetRotY
            nodes.rotation.x = targetRotX
            lines.rotation.y = time * 0.15 + targetRotY
            lines.rotation.x = targetRotX

            // Dust slow drift
            dust.rotation.y = time * 0.02
            dust.rotation.x = time * 0.01

            // Pulsing glow
            const pulseVal = 0.06 + Math.sin(time * 2) * 0.025
            globeMat.opacity = pulseVal
            lineMat.opacity = 0.12 + Math.sin(time * 2) * 0.05

            renderer.render(scene, camera)
        }
        animate()

        // --- Resize ---
        const handleResize = () => {
            camera.aspect = container.clientWidth / container.clientHeight
            camera.updateProjectionMatrix()
            renderer.setSize(container.clientWidth, container.clientHeight)
        }
        window.addEventListener('resize', handleResize)

        return () => {
            cancelAnimationFrame(animId)
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('resize', handleResize)
            renderer.dispose()
            globeGeo.dispose(); globeMat.dispose()
            innerGeo.dispose(); innerMat.dispose()
            nodeGeo.dispose(); nodeMat.dispose()
            lineGeo.dispose(); lineMat.dispose()
            dustGeo.dispose(); dustMat.dispose()
            if (container.contains(renderer.domElement)) {
                container.removeChild(renderer.domElement)
            }
        }
    }, [])

    return <div ref={containerRef} className="hero-canvas" />
}
