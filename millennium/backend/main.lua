local millennium = require("millennium")
local http = require("http")
local logger = require("logger")

local cached_body = "{}"
local cached_at = 0
local TTL = 6 * 3600

local URLS = {
  "https://open.er-api.com/v6/latest/USD",
  "https://api.frankfurter.dev/v1/latest?base=USD",
}

local function fetch_rates()
  for _, url in ipairs(URLS) do
    local res, err = http.get(url, { timeout = 15 })
    if res and res.status == 200 and res.body and #res.body > 0 then
      cached_body = res.body
      cached_at = os.time()
      logger:info("currency rates updated from " .. url)
      return cached_body
    end
    logger:warn("rate fetch failed: " .. tostring(err or (res and res.status)))
  end
  return cached_body
end

function get_rates()
  if cached_body == "{}" or (os.time() - cached_at) > TTL then
    fetch_rates()
  end
  return cached_body
end

local function on_load()
  millennium.ready()
  fetch_rates()
end

return {
  on_load = on_load,
  on_unload = function() end,
}
