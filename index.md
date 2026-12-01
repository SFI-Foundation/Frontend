---
layout: sfi
body_class: sfi-home
title: Motorsports Safety Standards
nav_title: Home
description: Explore SFI Foundation specifications, equipment testing, and certification programs for motorsports safety.
permalink: /
---
<header class="sfi-home-hero">
  <div class="sfi-home-hero-inner">
    <div class="sfi-banner-content">
      <p class="sfi-eyebrow">Setting the standard since 1978</p>
      <h1>Safety Standards That Drive <span>Motorsports Forward</span></h1>
      <p>Explore the specifications, certification programs, and resources that help keep motorsports safe.</p>
      <div class="sfi-home-hero-actions">
        <a class="sfi-btn sfi-btn-primary" href="{{ '/sfi-specs/' | relative_url }}" data-i18n="Find Specifications">Find Specifications</a>
        <a class="sfi-btn sfi-btn-secondary" href="{{ '/services/' | relative_url }}" data-i18n="Explore Programs">Explore Programs</a>
      </div>
    </div>
    {% include sfi/photograph.html key="hero" loading="eager" priority=true sizes="(max-width: 800px) calc(100vw - 32px), 540px" %}
  </div>
</header>
<section class="sfi-home-explore" aria-labelledby="explore-sfi">
  <div class="sfi-section-heading">
    <div>
      <p class="sfi-eyebrow">Your next step</p>
      <h2 id="explore-sfi">Explore SFI</h2>
    </div>
    <p>Standards. Programs. Resources.</p>
  </div>
  <div class="sfi-home-paths">
    {% for item in site.data.sfi_home_paths %}
    <article class="sfi-home-path">
      {% include sfi/photograph.html key=item.photograph caption=false decorative=true sizes="(max-width: 800px) calc(100vw - 32px), 368px" %}
      <div class="sfi-home-path-content">
        <h3 data-i18n="{{ item.title | escape }}">{{ item.title | escape }}</h3>
        <p data-i18n="{{ item.description | escape }}">{{ item.description | escape }}</p>
        <a class="sfi-btn sfi-btn-secondary" href="{{ item.url | relative_url }}" data-i18n="{{ item.action | escape }}">{{ item.action | escape }}</a>
      </div>
    </article>
    {% endfor %}
  </div>
  <nav class="sfi-home-more" aria-label="More from SFI" data-i18n-label="More from SFI">
    {% for item in site.data.sfi_home_navigation %}
    <a href="{{ item.url | relative_url }}" data-i18n="{{ item.title | escape }}">{{ item.title | escape }}</a>
    {% endfor %}
  </nav>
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
