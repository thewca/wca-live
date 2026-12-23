defmodule WcaLiveWeb.HomeController do
  use WcaLiveWeb, :controller

  def index(conn, _params) do
    redirect(conn, external: "https://www.worldcubeassociation.org/competitions/live")
  end
end
