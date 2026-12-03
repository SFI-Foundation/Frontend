---
layout: sfi
body_class: sfi-home
title: Motorsports Safety Standards
nav_title: Home
description: Explore SFI Foundation specifications, equipment testing, and certification programs for motorsports safety.
permalink: /
---
<header class="sfi-image-banner sfi-home-hero">
  {% include sfi/photograph.html key="hero" caption=false decorative=true loading="eager" priority=true sizes="100vw" %}
  <div class="sfi-banner-content">
    <p class="sfi-eyebrow">Setting the standard since 1978</p>
    <h1>Safety Standards That Drive <span>Motorsports Forward</span></h1>
    <p>Explore the specifications, certification programs, and resources that help keep motorsports safe.</p>
    <div class="sfi-home-hero-actions">
      <a class="sfi-btn sfi-btn-primary" href="{{ '/sfi-specs/' | relative_url }}">Find Specifications</a>
      <a class="sfi-btn sfi-btn-secondary" href="{{ '/services/' | relative_url }}" data-i18n="Explore Programs">Explore Programs</a>
      {% if jekyll.environment == 'development' and site.sfi_manufacturer_demo == true %}
      <a class="sfi-btn sfi-btn-secondary" href="{{ '/sfi-manufacturer-demo/' | relative_url }}">Manufacturer Dashboard</a>
      {% endif %}
      {% if jekyll.environment == 'development' and site.sfi_private_manufacturers == true %}
      <a class="sfi-btn sfi-btn-secondary" href="{{ '/sfi-manufacturer-records/' | relative_url }}">Staff manufacturer records</a>
      {% endif %}
    </div>
    <nav class="sfi-home-quick-links" aria-label="Explore SFI" data-i18n-label="Explore SFI">
      {% for item in site.data.sfi_home_navigation limit:3 %}
      <a href="{{ item.url | relative_url }}" data-i18n="{{ item.title | escape }}">{{ item.title | escape }}</a>
      {% endfor %}
    </nav>
  </div>
</header>
<div class="sfi-home-divider" aria-hidden="true"><span data-i18n="Standards. Programs. Resources.">Standards. Programs. Resources.</span></div>
<section class="sfi-home-explore" aria-labelledby="explore-sfi">
  <div class="sfi-home-explore-inner">
  <div class="sfi-section-heading">
    <div>
      <p class="sfi-eyebrow">Your next step</p>
      <h2 id="explore-sfi">Explore SFI</h2>
    </div>
    <p>Standards. Programs. Resources.</p>
  </div>
  {% include sfi/feature-grid.html %}
  </div>
</section>
<section class="sfi-home-purpose" aria-labelledby="sfi-purpose">
  <div class="sfi-home-purpose-inner">
    <div>
      <p class="sfi-eyebrow">Our purpose</p>
      <h2 id="sfi-purpose">A shared commitment to safer racing.</h2>
    </div>
    <div>
      <p>SFI Foundation is a nonprofit organization that issues and administers standards for specialty performance and racing equipment. We bring manufacturers, racers, and sanctioning bodies together around a common standard for quality assurance.</p>
      <a href="{{ '/about/' | relative_url }}">Learn about SFI Foundation &rarr;</a>
    </div>
  </div>
</section>
