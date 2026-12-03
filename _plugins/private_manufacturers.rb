# Empty view/controller only; all confidential data comes from the guarded API.
module SFI
  class PrivateManufacturers < Jekyll::Generator
    safe true
    priority :highest
    def generate(site)
      enabled = site.config.fetch('sfi_private_manufacturers', false)
      unless [true, false].include?(enabled)
        raise Jekyll::Errors::FatalException, 'sfi_private_manufacturers must be boolean'
      end
      return unless enabled
      unless Jekyll.env == 'development' && site.config['sfi_api_base'] == 'http://localhost:8605'
        raise Jekyll::Errors::FatalException, 'Private manufacturer view requires explicit localhost development configuration'
      end
      page = Jekyll::Page.new(site, site.source, '_internal', 'manufacturer-records.md')
      page.data['sitemap'] = false
      site.pages << page
      site.static_files << Jekyll::StaticFile.new(site, site.source, '_internal', 'manufacturer-records.js')
    end
  end
end
