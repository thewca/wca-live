defmodule WcaLiveWeb.LinkController do
  use WcaLiveWeb, :controller

  alias WcaLive.Competitions
  alias WcaLive.Scoretaking

  def competition(conn, %{"wca_id" => wca_id}) do
    with {:ok, competition} <- Competitions.fetch_competition_by_wca_id(wca_id) do
      redirect(conn, to: "/competitions/#{competition.id}")
    else
      :error -> redirect(conn, to: "/not-found")
    end
  end

  def round(conn, %{"wca_id" => wca_id, "event_id" => event_id, "round_number" => round_number}) do
    with {:ok, number} <- parse_number(round_number),
         {:ok, competition} <- Competitions.fetch_competition_by_wca_id(wca_id),
         {:ok, round} <-
           Scoretaking.fetch_round_by_event_and_number(competition.id, event_id, number) do
      redirect(conn, to: "/competitions/#{competition.id}/rounds/#{round.id}")
    else
      :error -> redirect(conn, to: "/not-found")
    end
  end

  def competitor(conn, %{"wca_id" => wca_id, "registrant_id_or_wca_id" => id}) do
    with {:ok, competition} <- Competitions.fetch_competition_by_wca_id(wca_id),
         {:ok, person} <- fetch_person(competition.id, id) do
      redirect(conn, to: "/competitions/#{competition.id}/competitors/#{person.id}")
    else
      :error -> redirect(conn, to: "/not-found")
    end
  end

  defp fetch_person(competition_id, id) do
    case parse_number(id) do
      {:ok, registrant_id} ->
        Competitions.fetch_person_by_registrant_id(competition_id, registrant_id)

      :error ->
        Competitions.fetch_person_by_wca_id(competition_id, id)
    end
  end

  defp parse_number(value) do
    case Integer.parse(value) do
      {number, ""} -> {:ok, number}
      _ -> :error
    end
  end
end
