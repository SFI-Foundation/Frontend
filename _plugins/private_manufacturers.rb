# Empty view/controller only; all confidential data comes from the guarded API.
module SFI
  # Private plugin inputs remain excluded from published output but participate
  # in the authenticated development server's normal source regeneration.
  module PrivateManufacturerWatch
    private
    def build_listener(site, options)
      interval = options['sfi_preview_polling_interval']
      return super unless Jekyll.env == 'development' && options['sfi_private_manufacturers'] == true && options['force_polling'] && interval
      unless interval.is_a?(Numeric) && interval.between?(1, 30)
        raise ArgumentError, 'Private preview polling interval must be between 1 and 30 seconds'
      end
      Listen.to(options['source'], :ignore => listen_ignore_paths(options),
                :force_polling => true, :latency => interval, &listen_handler(site))
    end

    def listen_ignore_paths(options)
      paths = super
      return paths unless Jekyll.env == 'development' && options['sfi_private_manufacturers'] == true
      paths.reject { |pattern| pattern.match?('_internal/manufacturer-records.md') }
    end
  end

  class PrivateManufacturers < Jekyll::Generator
    safe true
    priority :highest
    def generate(site)
      enabled = site.config.fetch('sfi_private_manufacturers', false)
      unless [true, false].include?(enabled)
        raise Jekyll::Errors::FatalException, 'sfi_private_manufacturers must be boolean'
      end
      imports = site.config.fetch('sfi_document_imports', false)
      accounts = site.config.fetch('sfi_manufacturer_accounts', false)
      management = site.config.fetch('sfi_record_management', false)
      unless [true, false].include?(management)
        raise Jekyll::Errors::FatalException, 'sfi_record_management must be boolean'
      end
      if management && !(enabled && accounts && imports)
        raise Jekyll::Errors::FatalException, 'Record management requires the private account and import configuration'
      end
      unless [true, false].include?(accounts)
        raise Jekyll::Errors::FatalException, 'sfi_manufacturer_accounts must be boolean'
      end
      if accounts && !enabled
        raise Jekyll::Errors::FatalException, 'Manufacturer accounts require the private development configuration'
      end
      unless [true, false].include?(imports)
        raise Jekyll::Errors::FatalException, 'sfi_document_imports must be boolean'
      end
      if imports && !enabled
        raise Jekyll::Errors::FatalException, 'Document imports require the private manufacturer development configuration'
      end
      reminders = site.config.fetch('sfi_expiration_reminders', false)
      unless [true, false].include?(reminders)
        raise Jekyll::Errors::FatalException, 'sfi_expiration_reminders must be boolean'
      end
      if reminders && !management
        raise Jekyll::Errors::FatalException, 'Expiration reminders require private record management'
      end
      return unless enabled
      unless Jekyll.env == 'development' && site.config['sfi_api_base'] == 'http://localhost:8605'
        raise Jekyll::Errors::FatalException, 'Private manufacturer view requires explicit localhost development configuration'
      end
      page = Jekyll::Page.new(site, site.source, '_internal', 'manufacturer-records.md')
      page.data['sitemap'] = false
      site.pages << page
      site.static_files << Jekyll::StaticFile.new(site, site.source, '_internal', 'manufacturer-records.js')
      if reminders
        site.pages << Jekyll::Page.new(site, site.source, '_internal', 'expiration-management.md')
        ['expiration-management.js', 'expiration-i18n.js', 'expiration-management.css'].each do |name|
          site.static_files << Jekyll::StaticFile.new(site, site.source, '_internal', name)
        end
      end
      if management
        site.pages << Jekyll::Page.new(site, site.source, '_internal', 'manufacturer-management.md')
        ['record-management.js', 'record-management-i18n.js', 'record-management.css'].each do |name|
          site.static_files << Jekyll::StaticFile.new(site, site.source, '_internal', name)
        end
      end
      if accounts
        ['manufacturer-access.md', 'manufacturer-accounts.md', 'manufacturer-portal.md'].each do |name|
          page = Jekyll::Page.new(site, site.source, '_internal', name)
          page.data['sitemap'] = false
          site.pages << page
        end
        ['manufacturer-access.js', 'manufacturer-access-nav.js', 'manufacturer-access-i18n.js', 'manufacturer-access.css'].each do |name|
          site.static_files << Jekyll::StaticFile.new(site, site.source, '_internal', name)
        end
      end
      if imports
        ['manufacturer-imports.md', 'manufacturer-import-history.md'].each do |name|
          page = Jekyll::Page.new(site, site.source, '_internal', name)
          page.data['sitemap'] = false
          site.pages << page
        end
        ['manufacturer-imports.js', 'manufacturer-import-nav.js', 'manufacturer-imports.css'].each do |name|
          site.static_files << Jekyll::StaticFile.new(site, site.source, '_internal', name)
        end
      end
    end
  end
end

# Prepared previews use --skip-initial-build. Install the guarded watcher adapter
# when plugins load, before Listen captures its ignore paths, rather than waiting
# for the first generator run. The adapter preserves production/native defaults.
require 'jekyll-watch'
unless Jekyll::Watcher.singleton_class.ancestors.include?(SFI::PrivateManufacturerWatch)
  Jekyll::Watcher.singleton_class.prepend(SFI::PrivateManufacturerWatch)
end
