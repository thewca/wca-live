defmodule WcaLiveWeb.HomeControllerTest do
  use WcaLiveWeb.ConnCase

  test "redirects the root to the WCA live results page", %{conn: conn} do
    assert redirected_to(get(conn, "/"), 302) ==
             "https://www.worldcubeassociation.org/competitions/live"
  end
end
