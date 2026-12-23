defmodule WcaLiveWeb.CatchAllControllerTest do
  use WcaLiveWeb.ConnCase

  test "redirects the root to the competitions page", %{conn: conn} do
    assert redirected_to(get(conn, "/"), 302) == "/competitions"
  end
end
