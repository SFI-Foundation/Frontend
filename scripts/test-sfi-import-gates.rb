# Test private publication gates without generating a site or fetching a theme.
require 'ostruct'
module Jekyll
  class Generator
    def self.safe(*) = nil
    def self.priority(*) = nil
  end
  module Errors
    class FatalException < StandardError; end
  end
  def self.env = ENV.fetch('JEKYLL_ENV', 'development')
  class Page
    attr_reader :data
    def initialize(*) = @data = {}
  end
  class StaticFile
    def initialize(*) = nil
  end
end
load File.expand_path('../_plugins/private_manufacturers.rb', __dir__)
gate = SFI::PrivateManufacturers.new
site = ->(config) { OpenStruct.new(config: config, source: '.', pages: [], static_files: []) }
reject = ->(config) {
  begin
    gate.generate(site.call(config))
    raise 'Unsafe private import configuration accepted'
  rescue Jekyll::Errors::FatalException
  end
}
['production', 'development'].each do |mode|
  ENV['JEKYLL_ENV'] = mode
  empty = site.call({'sfi_manufacturer_demo' => true}); gate.generate(empty); raise 'Default emitted private assets' unless empty.pages.empty? && empty.static_files.empty?
  [nil, 'true', 1].each { |value| reject.call({'sfi_document_imports' => value}) }
  reject.call({'sfi_document_imports' => true})
end
config = {'sfi_private_manufacturers' => true, 'sfi_document_imports' => true, 'sfi_api_base' => 'http://localhost:8605'}
ENV['JEKYLL_ENV'] = 'production'; reject.call(config)
ENV['JEKYLL_ENV'] = 'development'; reject.call(config.merge('sfi_api_base' => 'https://example.invalid'))
allowed = site.call(config); gate.generate(allowed)
raise 'Private development assets missing' unless allowed.pages.length == 3 && allowed.static_files.length == 4
puts 'PASS: strict import flags, default-off, production rejection, localhost-only opt-in and gated private assets'

# The private watcher must work independently of the deleted demo plugin.
watcher = Class.new do
  def listen_ignore_paths(*) = [/^_internal/, /^docs/]
  prepend SFI::PrivateManufacturerWatch
  def ignores(options) = listen_ignore_paths(options)
end.new
ENV['JEKYLL_ENV'] = 'development'
raise 'Private input still ignored' if watcher.ignores({'sfi_private_manufacturers' => true}).any? { |p| p.match?('_internal/manufacturer-imports.js') }
raise 'Public sources unexpectedly exposed' unless watcher.ignores({'sfi_private_manufacturers' => false}).any? { |p| p.match?('_internal/manufacturer-imports.js') }
ENV['JEKYLL_ENV'] = 'production'
raise 'Production watcher enabled private input' unless watcher.ignores({'sfi_private_manufacturers' => true}).any? { |p| p.match?('_internal/manufacturer-imports.js') }
puts 'PASS: private source watching is opt-in and independent of retired demonstrations'

ENV['JEKYLL_ENV'] = 'development'
[nil, 'true', 1].each { |value| reject.call(config.merge('sfi_manufacturer_accounts' => value)) }
reject.call({'sfi_manufacturer_accounts' => true})
ENV['JEKYLL_ENV'] = 'production'; reject.call(config.merge('sfi_manufacturer_accounts' => true))
ENV['JEKYLL_ENV'] = 'development'
accounts = site.call(config.merge('sfi_manufacturer_accounts' => true)); gate.generate(accounts)
raise 'Private account pages missing' unless accounts.pages.length == 6 && accounts.static_files.length == 8
puts 'PASS: manufacturer account scaffolds/controllers are strictly gated and production opt-in is rejected'

ENV['JEKYLL_ENV'] = 'development'
[nil, 'true', 1].each { |value| reject.call(config.merge('sfi_record_management' => value)) }
reject.call(config.merge('sfi_record_management' => true))
management_config = config.merge('sfi_manufacturer_accounts' => true, 'sfi_record_management' => true)
ENV['JEKYLL_ENV'] = 'production'; reject.call(management_config)
ENV['JEKYLL_ENV'] = 'development'
management = site.call(management_config); gate.generate(management)
raise 'Record management assets missing' unless management.pages.length == 7 && management.static_files.length == 11
puts 'PASS: record management requires private account/import flags and is never published in production'

ENV['JEKYLL_ENV'] = 'development'
[nil, 'true', 1].each { |value| reject.call(management_config.merge('sfi_expiration_reminders' => value)) }
reject.call(config.merge('sfi_expiration_reminders' => true))
ENV['JEKYLL_ENV'] = 'production'; reject.call(management_config.merge('sfi_expiration_reminders' => true))
ENV['JEKYLL_ENV'] = 'development'
reminders = site.call(management_config.merge('sfi_expiration_reminders' => true)); gate.generate(reminders)
raise 'Expiration assets missing' unless reminders.pages.length == 8 && reminders.static_files.length == 14
puts 'PASS: expiration planning is strictly private, dependent on record management and excluded from production'
