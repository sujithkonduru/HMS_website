
import { useEffect, useRef } from "react";
import Phaser from "phaser";

export default function PhaserBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    class BackgroundScene extends Phaser.Scene {
      constructor() {
        super("BackgroundScene");
        this.particles = [];
      }

      create() {
        const { width, height } = this.scale;

        this.graphics = this.add.graphics();
        this.createParticles(width, height);

        this.scale.on("resize", this.handleResize, this);
      }

      
createParticles(width, height) {
  this.particles = [];

  const count = Math.min(
    90,
    Math.max(40, Math.floor((width * height) / 15000))
  );

  for (let i = 0; i < count; i++) {
    const radius = Phaser.Math.FloatBetween(2, 3.8);

    const particle = this.add.circle(
      Phaser.Math.Between(0, width),
      Phaser.Math.Between(0, height),
      radius,
      0x36e0d1,
      Phaser.Math.FloatBetween(0.65, 1)
    );

    particle.speedX = Phaser.Math.FloatBetween(-0.25, 0.25);
    particle.speedY = Phaser.Math.FloatBetween(-0.25, 0.25);
    particle.baseAlpha = particle.alpha;

    this.particles.push(particle);
  }
}


      handleResize(gameSize) {
        this.particles.forEach((particle) => particle.destroy());
        this.createParticles(gameSize.width, gameSize.height);
      }

      update() {
        const { width, height } = this.scale;

        this.graphics.clear();

        this.particles.forEach((particle, index) => {
          particle.x += particle.speedX;
          particle.y += particle.speedY;

          if (particle.x < 0 || particle.x > width) {
            particle.speedX *= -1;
          }

          if (particle.y < 0 || particle.y > height) {
            particle.speedY *= -1;
          }

          particle.alpha =
            particle.baseAlpha * (0.75 + Math.sin(this.time.now * 0.001 + index) * 0.25);

          for (let j = index + 1; j < this.particles.length; j++) {
            const other = this.particles[j];
            const distance = Phaser.Math.Distance.Between(
              particle.x,
              particle.y,
              other.x,
              other.y
            );

            if (distance < 145) {
              const alpha = (1 - distance / 145) * 0.24;

              this.graphics.lineStyle(1, 0x42cfc9, alpha);
              this.graphics.lineBetween(
                particle.x,
                particle.y,
                other.x,
                other.y
              );
            }
          }
        });
      }
    }

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: containerRef.current,
      transparent: true,
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
      scene: BackgroundScene,
      render: {
        antialias: true,
        transparent: true,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      fps: {
        target: 30,
        forceSetTimeOut: true,
      },
      banner: false,
    });

    return () => {
      game.destroy(true);
    };
  }, []);

  return <div ref={containerRef} className="phaser-background" />;
}
