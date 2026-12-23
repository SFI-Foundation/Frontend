require 'jekyll'
require 'jekyll-watch'
require 'tmpdir'
require 'fileutils'
require_relative '../_plugins/private_manufacturers'

raise 'Prepared startup must install private watching before any generator runs' unless Jekyll::Watcher.singleton_class.ancestors.include?(SFI::PrivateManufacturerWatch)
original = Listen.method(:to)
previous = ENV['JEKYLL_ENV']
calls = []
Listen.define_singleton_method(:to) { |*args, **kwargs, &block| calls << [args, kwargs]; :listener }
begin
  ENV['JEKYLL_ENV'] = 'development'
  Dir.mktmpdir('sfi-watcher-test-') do |source|
    FileUtils.mkdir_p(File.join(source, '_internal'))
    options = {'source' => source, 'destination' => File.join(source, '_site'),
      'exclude' => ['_internal'], 'force_polling' => true,
      'sfi_private_manufacturers' => true, 'sfi_preview_polling_interval' => 5}
    Jekyll::Watcher.send(:build_listener, nil, options)
    raise 'Expected configured polling' unless calls.last[1][:latency] == 5 && calls.last[1][:force_polling]
    raise 'Private source changes must remain watched' if calls.last[1][:ignore].any? { |r| r.match?('_internal/expiration-management.js') }
    Jekyll::Watcher.send(:build_listener, nil, options.reject { |k, _| k == 'sfi_preview_polling_interval' })
    raise 'Unconfigured previews changed' if calls.last[1].key?(:latency)
    Jekyll::Watcher.send(:build_listener, nil, options.merge('force_polling' => false))
    raise 'Native watcher changed' if calls.last[1].key?(:latency)
    ENV['JEKYLL_ENV'] = 'production'
    Jekyll::Watcher.send(:build_listener, nil, options)
    raise 'Production watcher changed' if calls.last[1].key?(:latency)
    ENV['JEKYLL_ENV'] = 'development'
    begin
      Jekyll::Watcher.send(:build_listener, nil, options.merge('sfi_preview_polling_interval' => 0))
      raise 'Invalid interval accepted'
    rescue ArgumentError
    end
  end
  puts 'PASS: bounded private polling, private source watching, unchanged defaults/native/production behavior'
ensure
  Listen.define_singleton_method(:to, original)
  ENV['JEKYLL_ENV'] = previous
end
