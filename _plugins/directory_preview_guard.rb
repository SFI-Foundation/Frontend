# Refuse accidental publication of the isolated synthetic API configuration.
Jekyll::Hooks.register :site, :after_init do |site|
  preview = site.config.fetch('sfi_directory_preview', false)
  unless [true, false].include?(preview)
    raise Jekyll::Errors::FatalException, 'sfi_directory_preview must be boolean'
  end
  demo_api = site.config['sfi_api_base'].to_s.match?(%r{\Ahttps?://(?:localhost|127\.0\.0\.1):8607(?:/|\z)})
  if preview || demo_api
    unless Jekyll.env == 'development' && preview && site.config['sfi_api_base'] == 'http://127.0.0.1:8607'
      raise Jekyll::Errors::FatalException, 'Directory preview requires explicit isolated development configuration'
    end
    if %w[sfi_private_manufacturers sfi_document_imports sfi_manufacturer_accounts sfi_record_management sfi_expiration_reminders].any? { |key| site.config[key] == true }
      raise Jekyll::Errors::FatalException, 'Directory preview cannot enable private application features'
    end
  end
end
