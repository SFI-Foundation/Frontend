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
    <nav class="sfi-home-quick-links" aria-label="Explore SFI" data-i18n-label="Explore SFI">
      {% for item in site.data.sfi_home_navigation limit:3 %}
      <a href="{{ item.url | relative_url }}" data-i18n="{{ item.title | escape }}">{{ item.title | escape }}</a>
      {% endfor %}
    </nav>
  </div>
</header>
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
