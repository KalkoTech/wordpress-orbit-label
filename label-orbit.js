(function() {
  const delaytime = 2000;

  function initializeOrbit(orbit) {
    // Voorkom dubbele initialisatie
    if (orbit.dataset.orbitInitialized === 'true') {
      return;
    }
    orbit.dataset.orbitInitialized = 'true';
    
    const labels = Array.from(orbit.querySelectorAll(".orbit-label"));
    const total = labels.length;
    const angleStep = (2 * Math.PI) / total;
    let started = false;
    let allTimeouts = [];
    let observer = null;
    let isAnimating = false;
    
    // Pas container hoogte aan op basis van aantal labels (alleen landscape)
    function adjustContainerHeight() {
      const isLandscape = window.innerHeight <= 600 && window.innerWidth > window.innerHeight;
      if (isLandscape) {
        // Bereken benodigde hoogte: basis + extra per label boven de 8
        const baseHeight = 380; // Basis hoogte voor 8 labels
        const extraPerLabel = total > 8 ? (total - 8) * 35 : 0; // 35px extra per label
        const calculatedHeight = baseHeight + extraPerLabel;
        const maxHeight = window.innerHeight * 0.95 - 75;
        orbit.style.maxHeight = `${Math.min(calculatedHeight, maxHeight)}px`;
      } else {
        // Reset maxHeight voor portrait/desktop
        orbit.style.maxHeight = '';
      }
    }
    
    adjustContainerHeight();

    function resetLabels() {
      allTimeouts.forEach(id => clearTimeout(id));
      allTimeouts = [];
      isAnimating = false;
      labels.forEach(label => {
        label.style.opacity = 0;
        label.style.transform = "translate(-50%, -50%)";
      });
    }

    // DEBUG: Voeg ellips en border visualization toe
    function drawDebugShapes(radiusX, radiusY) {
      // Verwijder oude debug shapes
      const oldShapes = orbit.querySelectorAll('.debug-shape');
      oldShapes.forEach(shape => shape.remove());
      
      // Teken container border
      const border = document.createElement('div');
      border.className = 'debug-shape';
      border.style.cssText = `
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        border: 2px dashed red;
        pointer-events: none;
        z-index: 1000;
      `;
      orbit.appendChild(border);
      
      // Teken ellips
      const ellipse = document.createElement('div');
      ellipse.className = 'debug-shape';
      ellipse.style.cssText = `
        position: absolute;
        top: 50%;
        left: 50%;
        width: ${radiusX * 2}px;
        height: ${radiusY * 2}px;
        transform: translate(-50%, -50%);
        border: 2px solid blue;
        border-radius: 50%;
        pointer-events: none;
        z-index: 999;
      `;
      orbit.appendChild(ellipse);
    }
    
    function animateOrbit() {
      // Voorkom dat animatie start als er al een bezig is
      if (isAnimating) {
        return;
      }
      
      resetLabels();
      isAnimating = true;

      const shuffled = labels.sort(() => Math.random() - 0.5);
      
      // STAP 1: Meet EERST alle labels om totale ruimte te berekenen
      const labelMeasurements = [];
      shuffled.forEach((label, idx) => {
        // Maak tijdelijk zichtbaar om te meten
        label.style.opacity = 0;
        label.style.visibility = 'visible';
        label.style.position = 'absolute';
        label.style.transform = 'translate(-50%, -50%)';
        
        const rect = label.getBoundingClientRect();
        labelMeasurements.push({
          label: label,
          width: rect.width,
          height: rect.height,
          index: idx
        });
        
        // Verberg weer
        label.style.opacity = 0;
        label.style.visibility = 'hidden';
      });
      
      // STAP 2: Bereken ellips radius (we doen dit hier om omtrek te kunnen berekenen)
      const orbitRect = orbit.getBoundingClientRect();
      const isMobile = window.innerWidth <= 480;
      const isLandscape = window.innerHeight <= 600 && window.innerWidth > window.innerHeight;
      
      let baseRadiusX, baseRadiusY;
      if (isLandscape) {
        // Landscape: gebruik maximale ruimte (rondere ellips)
        baseRadiusX = orbitRect.width / 3.0; // Breedte
        baseRadiusY = orbitRect.height / 2.2; // Hoogte
      } else if (isMobile) {
        baseRadiusX = orbitRect.width / 3.5; // Breder
        baseRadiusY = orbitRect.height / 2.5; // Hoger
      } else {
        baseRadiusX = orbitRect.width / 3.2; // Breder
        baseRadiusY = orbitRect.height / 2.4; // Hoger
      }
      
      // DEBUG: Teken ellips en border
      // drawDebugShapes(baseRadiusX, baseRadiusY);
      
      // STAP 3: Bereken hoeveel ruimte elk label inneemt op de cirkel (in radialen)
      // Arc length = radius × angle, dus angle = arc length / radius
      const minGap = 25; // Minimale ruimte tussen labels
      const angleOffsets = labelMeasurements.map(m => {
        // Bereken hoeveel hoek dit label inneemt op de ellips
        const arcLength = m.height + minGap;
        // Gebruik gemiddelde radius voor benadering
        const avgRadius = (baseRadiusX + baseRadiusY) / 2;
        return arcLength / avgRadius;
      });
      
      // STAP 4: Bereken Y grenzen voor top en bottom labels
      // Top label Y positie (bovenkant moet vrij blijven)
      const topLabelY = -baseRadiusY;
      const topLabelHeight = labelMeasurements[0].height;
      const topLabelBottomY = topLabelY + topLabelHeight / 2;
      
      // Bottom label Y positie (onderkant moet vrij blijven)
      const bottomLabelY = baseRadiusY;
      const bottomLabelHeight = labelMeasurements[1] ? labelMeasurements[1].height : labelMeasurements[0].height;
      const bottomLabelTopY = bottomLabelY - bottomLabelHeight / 2;
      
      // Beschikbare Y ruimte voor links/rechts labels
      const minY = topLabelBottomY + 5; // 5px margin
      const maxY = bottomLabelTopY - 5;
      const availableYRange = maxY - minY;
      
      // STAP 5: Verdeel posities
      const circlePositions = [];
      
      if (total >= 2) {
        // Top label
        circlePositions.push({ 
          angle: -Math.PI / 2,
          zone: 'top'
        });
        
        // Bottom label
        circlePositions.push({ 
          angle: Math.PI / 2,
          zone: 'bottom'
        });
        
        // Rest verdelen over links en rechts - MAAR alleen tussen minY en maxY
        const remainingCount = total - 2;
        const leftCount = Math.ceil(remainingCount / 2);
        const rightCount = Math.floor(remainingCount / 2);
        
        // RECHTERKANT: Bereken totale hoogte van alleen de labels (zonder gaps)
        let totalRightLabelHeight = 0;
        for (let i = 0; i < rightCount; i++) {
          const labelIdx = 2 + i;
          totalRightLabelHeight += labelMeasurements[labelIdx]?.height || 40;
        }
        
        // Bereken dynamische gap tussen labels op rechterkant
        const rightRemainingSpace = availableYRange - totalRightLabelHeight;
        const rightGap = rightCount > 1 ? rightRemainingSpace / (rightCount + 1) : rightRemainingSpace / 2;
        
        // Plaats rechter labels met dynamische gaps
        let currentY = minY + rightGap;
        
        for (let i = 0; i < rightCount; i++) {
          const labelIdx = 2 + i;
          const labelHeight = labelMeasurements[labelIdx]?.height || 40;
          
          // Plaats label center
          const yPos = currentY + labelHeight / 2;
          
          // Bereken hoek op basis van Y positie: y = radius * sin(angle)
          const angle = Math.asin(Math.min(1, Math.max(-1, yPos / baseRadiusY)));
          
          circlePositions.push({ 
            angle: angle,
            zone: 'right'
          });
          
          // Update currentY: voeg label hoogte + gap toe
          currentY += labelHeight + rightGap;
        }
        
        // LINKERKANT: Bereken totale hoogte van alleen de labels (zonder gaps)
        let totalLeftLabelHeight = 0;
        for (let i = 0; i < leftCount; i++) {
          const labelIdx = 2 + rightCount + i;
          totalLeftLabelHeight += labelMeasurements[labelIdx]?.height || 40;
        }
        
        // Bereken dynamische gap tussen labels op linkerkant
        const leftRemainingSpace = availableYRange - totalLeftLabelHeight;
        const leftGap = leftCount > 1 ? leftRemainingSpace / (leftCount + 1) : leftRemainingSpace / 2;
        
        // Plaats linker labels met dynamische gaps
        currentY = minY + leftGap;
        
        for (let i = 0; i < leftCount; i++) {
          const labelIdx = 2 + rightCount + i;
          const labelHeight = labelMeasurements[labelIdx]?.height || 40;
          
          // Plaats label center
          const yPos = currentY + labelHeight / 2;
          
          // Bereken hoek op basis van Y positie (linkerkant = negatieve X)
          const angle = Math.PI - Math.asin(Math.min(1, Math.max(-1, yPos / baseRadiusY)));
          
          circlePositions.push({ 
            angle: angle,
            zone: 'left'
          });
          
          // Update currentY: voeg label hoogte + gap toe
          currentY += labelHeight + leftGap;
        }
      } else {
        circlePositions.push({ angle: -Math.PI / 2, zone: 'top' });
      }
      
      // Shuffle de posities random
      const shuffledPositions = circlePositions.sort(() => Math.random() - 0.5);
      
      let centerDelay = 0;
      const placedLabels = [];

      shuffled.forEach((label, i) => {
        const showId = setTimeout(() => {
          // Toon label in centrum met offset
          const offsetAngle = (i / total) * 2 * Math.PI;
          const smallOffset = 15;
          const offsetX = smallOffset * Math.cos(offsetAngle);
          const offsetY = smallOffset * Math.sin(offsetAngle);
          
          label.style.visibility = 'visible';
          label.style.zIndex = 10;
          label.style.opacity = 1;
          label.style.transform = `translate(calc(${offsetX}px - 50%), calc(${offsetY}px - 50%)) scale(1.2)`;

          const moveId = setTimeout(() => {
            // Gebruik gemeten afmetingen
            const measurement = labelMeasurements[i];
            const labelWidth = measurement.width;
            const labelHeight = measurement.height;
            
            const rect = orbit.getBoundingClientRect();
            const isMobile = window.innerWidth <= 480;
            const isLandscape = window.innerHeight <= 600 && window.innerWidth > window.innerHeight;
            
            // STAP 3: Gebruik berekende positie
            const position = shuffledPositions[i];
            const angle = position.angle;
            
            // STAP 4: Gebruik exact dezelfde radius als de debug-ellipse
            const radiusX = baseRadiusX;
            const radiusY = baseRadiusY;
            
            // STAP 5: Plaats op die cirkel positie
            const x = radiusX * Math.cos(angle);
            const y = radiusY * Math.sin(angle);

            // STAP 7: Beweeg label
            label.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 50%))`;
            label.style.zIndex = 1;
          }, 1000);

          allTimeouts.push(moveId);
        }, centerDelay);

        allTimeouts.push(showId);
        centerDelay += delaytime;
      });

      const restartId = setTimeout(() => {
        // Check of de animatie niet gestopt is door viewport exit
        if (!started) {
          isAnimating = false;
          return;
        }
        
        isAnimating = false;
        resetLabels();
        const nextLoopId = setTimeout(() => {
          // Dubbele check: alleen herstarten als nog steeds in viewport en niet al aan het animeren
          if (started && !isAnimating) {
            animateOrbit();
          }
        }, delaytime);
        allTimeouts.push(nextLoopId);
      }, shuffled.length * delaytime + delaytime);

      allTimeouts.push(restartId);
    }

    observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !started) {
          started = true;
          // Extra delay voor iPhone om te zorgen dat vorige animatie klaar is
          setTimeout(() => {
            if (started) { // Check nog een keer of het nog steeds zichtbaar is
              animateOrbit();
            }
          }, 100);
        } else if (!entry.isIntersecting) {
          started = false;
          // Stop alle timeouts en reset
          allTimeouts.forEach(id => clearTimeout(id));
          allTimeouts = [];
          isAnimating = false;
        }
      });
    }, {
      threshold: 0.3,
      rootMargin: '0px' // Voorkom overlap tussen observers
    });

    observer.observe(orbit);
    
    // Herpositioneer zichtbare labels bij schermrotatie of resize
    function repositionVisibleLabels() {
      const rect = orbit.getBoundingClientRect();
      const isMobile = window.innerWidth <= 480;
      const isLandscape = window.innerHeight <= 600 && window.innerWidth > window.innerHeight;
      
      let radiusX, radiusY;
      if (isLandscape) {
        radiusX = rect.width / 2.2;
        radiusY = rect.height / 2.5;
      } else if (isMobile) {
        radiusX = rect.width / 2.6;
        radiusY = rect.height / 2.2;
      } else {
        radiusX = rect.width / 2.3;
        radiusY = rect.height / 2.3;
      }
      
      labels.forEach((label, index) => {
        if (label.style.opacity === '1') {
          // Label is zichtbaar, herpositioneer het
          const currentTransform = label.style.transform;
          
          // Check of label in centrum is (heeft scale)
          if (currentTransform.includes('scale')) {
            // Laat centrum labels met rust
            return;
          }
          
          // Bereken nieuwe positie voor orbit labels
          const angle = index * angleStep;
          const x = radiusX * Math.cos(angle);
          const y = radiusY * Math.sin(angle);
          label.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 50%))`;
        }
      });
    }
    
    let resizeTimeout;
    let lastWidth = window.innerWidth;
    let lastHeight = window.innerHeight;
    let lastOrientation = window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
    
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        const currentWidth = window.innerWidth;
        const currentHeight = window.innerHeight;
        const currentOrientation = currentHeight > currentWidth ? 'portrait' : 'landscape';
        
        // Check of oriëntatie is veranderd
        const orientationChanged = lastOrientation !== currentOrientation;
        
        // Check of er daadwerkelijk iets veranderd is (Safari fix)
        if (currentWidth !== lastWidth || currentHeight !== lastHeight) {
          lastWidth = currentWidth;
          lastHeight = currentHeight;
          lastOrientation = currentOrientation;
          
          adjustContainerHeight();
          
          // Bij oriëntatie wijziging: reset en herstart animatie
          if (orientationChanged && started) {
            resetLabels();
            isAnimating = false;
            setTimeout(() => {
              if (started) {
                animateOrbit();
              }
            }, 300);
          } else if (started) {
            repositionVisibleLabels();
          }
        }
      }, 150); // Iets langere timeout voor Safari
    };
    
    // Meerdere events voor betere Safari compatibiliteit
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => {
      // Extra timeout voor orientationchange in Safari
      setTimeout(handleResize, 200);
    });
    
    // Visualviewport API voor moderne Safari
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize);
    }
    
    // Cleanup functie voor als WordPress de content verwijdert
    orbit.addEventListener('DOMNodeRemoved', function() {
      if (observer) {
        observer.disconnect();
      }
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize);
      }
      clearTimeout(resizeTimeout);
      resetLabels();
    }, { once: true });
  }

  // Initialiseer alle orbits
  let hasInitialized = false;
  
  function initializeAllOrbits() {
    // Voorkom dubbele initialisatie
    if (hasInitialized) {
      return;
    }
    
    const orbits = document.querySelectorAll(".label-orbit");
    if (orbits.length === 0) {
      return; // Geen orbits gevonden, probeer later opnieuw
    }
    
    hasInitialized = true;
    console.log('Found orbits:', orbits.length); // Debug
    orbits.forEach((orbit) => {
      initializeOrbit(orbit);
    });
  }

  // Multi-strategie initialisatie voor WordPress compatibiliteit
  function tryInitialize() {
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      setTimeout(initializeAllOrbits, 100);
    }
  }

  // Start direct als mogelijk
  tryInitialize();

  // Probeer bij DOMContentLoaded
  document.addEventListener("DOMContentLoaded", function() {
    setTimeout(initializeAllOrbits, 100);
  });

  // Probeer bij window load (laatste kans)
  window.addEventListener("load", function() {
    setTimeout(initializeAllOrbits, 200);
  });

  // Observeer nieuwe orbits die later worden toegevoegd (WordPress blocks)
  if (typeof MutationObserver !== 'undefined') {
    setTimeout(function() {
      if (!document.body) return;
      
      const mutationObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === 1) { // Element node
              if (node.classList && node.classList.contains('label-orbit')) {
                initializeOrbit(node);
              }
              // Check ook kinderen
              if (node.querySelectorAll) {
                node.querySelectorAll('.label-orbit').forEach(initializeOrbit);
              }
            }
          });
        });
      });

      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true
      });
    }, 500);
  }
})();
