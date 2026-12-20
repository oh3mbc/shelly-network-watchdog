# Shelly Network Watchdog

A native JavaScript watchdog for a Shelly Plus Plug S (Generation 2). It turns the
plug on at startup and checks Wi-Fi, the local gateway, and internet connectivity.

## Behavior

1. The relay starts enabled.
2. After 30 seconds, it checks:
   - Shelly Wi-Fi status and DHCP address
   - Reachability of the local gateway
   - Reachability of `8.8.8.8`
3. If all checks pass, the script waits 15 minutes before checking again.
4. If any check fails, the script waits 15 minutes and retries.
5. If any check fails on the retry, the relay is disabled for 15 seconds.
6. The relay is enabled again, followed by a 15-minute delay before the next check.

## Gateway address

The script reads the DHCP-assigned IP address through `Wifi.GetStatus` and derives
the gateway URL for a `/24` subnet by changing the final IPv4 octet to `1`.

For example, `192.168.0.123` produces the assumed gateway `192.168.0.1`.
These addresses are examples; the script calculates the assumed gateway itself.
Shelly's local RPC API does not expose the DHCP-assigned gateway address directly
in the tested firmware.

## Internet check

The internet check sends an HTTP request to `http://8.8.8.8/`. This avoids ICMP
ping, which is not available through Shelly's script RPC in the tested firmware.

The gateway and internet endpoints must respond to plain HTTP with a status code
to be considered reachable. Firewalls or restrictive networks may need an
appropriate local URL or proxy behavior.

## Installation

On a Shelly Plus device:

1. Open `http://<Shelly-IP>/` in a browser.
2. Open **Scripts**.
3. Create a script named `Network Watchdog`.
4. Paste the contents of `shelly-network-watchdog.js`.
5. Enable **Run on startup**.
6. Start the script.

The script does not need the Shelly's IP address configured in its code.
