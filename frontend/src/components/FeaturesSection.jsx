import React, { useEffect, useRef } from "react";
import Phaser from "phaser";
import {
  ArrowRight,
  Sparkles,
  Activity,
} from "lucide-react";
import "./FeaturesSection.css";

const FeaturesParticles = () => {
  const gameRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    class ParticleScene extends Phaser.Scene {
      constructor() {
        super("FeaturesParticles");
        this.particles = [];
      }

      create() {
        this.graphics = this.add.graphics();

        const width = this.scale.width;
        const height = this.scale.height;

        for (let i = 0; i < 65; i++) {
          this.particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            radius: Math.random() * 2 + 0.8,
            alpha: Math.random() * 0.45 + 0.15,
          });
        }

        this.scale.on("resize", () => {
          this.graphics.clear();
        });
      }

      update() {
        const width = this.scale.width;
        const height = this.scale.height;

        this.graphics.clear();

        this.particles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0 || p.x > width) p.vx *= -1;
          if (p.y < 0 || p.y > height) p.vy *= -1;

          this.graphics.fillStyle(0x45c8d8, p.alpha);
          this.graphics.fillCircle(p.x, p.y, p.radius);

          this.particles.forEach((other) => {
            const dx = p.x - other.x;
            const dy = p.y - other.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 115) {
              const opacity = (1 - distance / 115) * 0.16;

              this.graphics.lineStyle(
                1,
                0x45c8d8,
                opacity
              );

              this.graphics.lineBetween(
                p.x,
                p.y,
                other.x,
                other.y
              );
            }
          });
        });
      }
    }

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: containerRef.current,
      transparent: true,
      backgroundColor: "rgba(0,0,0,0)",
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: "100%",
        height: "100%",
      },
      render: {
        antialias: true,
        transparent: true,
      },
      scene: ParticleScene,
      banner: false,
    });

    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="features-phaser-background"
      aria-hidden="true"
    />
  );
};

const FeaturesSection = ({ features }) => {
  return (
    <section className="section section-soft features-showcase" id="features">
      <FeaturesParticles />

      <div className="features-orb features-orb-one" />
      <div className="features-orb features-orb-two" />

      <div className="hms-container features-container">

        <div className="section-heading features-heading">
          <div className="features-eyebrow">
            <Sparkles size={15} />
            <span>EXPLORE THE CAPABILITIES</span>
          </div>

          <h2>
            Everything your hospital
            <span> needs to work as one.</span>
          </h2>

          <p>
            Explore the core modules that support clinical teams and
            hospital operations through a connected digital platform.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <article
                className="feature-card"
                key={feature.number}
                style={{
                  "--card-index": index,
                }}
              >
                <div className="feature-image-wrap">

                  <img
                    src={feature.image}
                    alt={feature.title}
                    loading="lazy"
                  />

                  <div className="feature-image-overlay" />

                  <span className="feature-number">
                    MODULE {String(feature.number).padStart(2, "0")}
                  </span>

                  <div className="feature-image-icon">
                    <Icon size={23} />
                  </div>

                  <div className="feature-image-glow" />

                  <div className="feature-image-scan" />

                </div>

                <div className="feature-content">

                  <div className="feature-topline">
                    <span className="feature-icon">
                      <Icon size={19} />
                    </span>

                    <span className="feature-module-label">
                      <Activity size={12} />
                      HMS MODULE
                    </span>
                  </div>

                  <h3>{feature.title}</h3>

                  <p>{feature.description}</p>

                  <a className="feature-link" href="#demo">
                    <span>Discover module</span>
                    <ArrowRight size={15} />
                  </a>

                </div>

                <div className="feature-card-border" />
              </article>
            );
          })}
        </div>

        <div className="features-bottom">
          <span className="features-bottom-line" />
          <p>
            <span className="features-bottom-dot" />
            One connected platform. Every hospital operation.
          </p>
          <span className="features-bottom-line" />
        </div>

      </div>
    </section>
  );
};

export default FeaturesSection;